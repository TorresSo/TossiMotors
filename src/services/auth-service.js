const AppError = require('../errors/app-error');
const publicUser = require('../serializers/user');
const invalidCredentials = () => new AppError(401, 'INVALID_CREDENTIALS', 'Email o contraseña incorrectos.');
const unauthenticated = () => new AppError(401, 'UNAUTHENTICATED', 'Autenticación requerida.');
const invalidReset = () => new AppError(400, 'INVALID_RESET_TOKEN', 'Token de recuperación inválido o vencido.');
const recoveryMessage = 'Si corresponde, recibirás instrucciones para restablecer la contraseña.';

class AuthService {
  constructor({ users, resets, unitOfWork, passwords, tokens, emailSender, resetLifetimeMs, now = () => new Date(), logger = console }) {
    Object.assign(this, { users, resets, unitOfWork, passwords, tokens, emailSender, resetLifetimeMs, now, logger });
  }
  async register(data) {
    const passwordHash = await this.passwords.hash(data.password);
    return this.unitOfWork.run('initial-admin', async (tx) => {
      if (await this.users.count(tx)) throw new AppError(409, 'REGISTRATION_CLOSED', 'El registro inicial ya fue realizado.');
      return this.createUser(data, passwordHash, tx);
    });
  }
  async createAdmin(actor, data) {
    const passwordHash = await this.passwords.hash(data.password);
    return this.unitOfWork.run(`user:${actor.id}`, async (tx) => {
      const current = await this.requireCurrent(actor, tx);
      if (current.role !== 'ADMIN') throw new AppError(403, 'FORBIDDEN', 'Permiso insuficiente.');
      return this.createUser(data, passwordHash, tx);
    });
  }
  async createUser(data, passwordHash, tx) {
    if (await this.users.findByEmail(data.email, tx)) throw new AppError(409, 'EMAIL_IN_USE', 'El email ya está registrado.');
    const { name, surname, email, phone } = data;
    return publicUser(await this.users.create({ name, surname, email, phone, passwordHash, role: 'ADMIN', active: true, tokenVersion: 0 }, tx));
  }
  async login({ email, password }) {
    const user = await this.users.findByEmail(email);
    const valid = await this.passwords.verify(password, user?.passwordHash);
    if (!user || !valid || !user.active) throw invalidCredentials();
    return { accessToken: this.tokens.sign(user), tokenType: 'Bearer', expiresIn: this.tokens.expiresIn, user: publicUser(user) };
  }
  async authenticate(token) {
    let claims;
    try { claims = this.tokens.verify(token); } catch { throw unauthenticated(); }
    const user = await this.requireCurrent(claims);
    return { id: user.id, tokenVersion: user.tokenVersion, role: user.role, email: user.email };
  }
  async requireCurrent(actor, tx) {
    const user = await this.users.findById(actor.id, tx);
    if (!user?.active || user.tokenVersion !== actor.tokenVersion) throw unauthenticated();
    return user;
  }
  async logout(actor) {
    await this.unitOfWork.run(`user:${actor.id}`, async (tx) => {
      await this.requireCurrent(actor, tx);
      await this.users.incrementVersion(actor.id, tx);
    });
  }
  async forgotPassword({ email }) {
    const user = await this.users.findByEmail(email);
    if (!user?.active) return { message: recoveryMessage };
    const rawToken = this.tokens.random();
    const reset = await this.unitOfWork.run(`user:${user.id}`, async (tx) => {
      const current = await this.users.findById(user.id, tx);
      if (!current?.active || current.email !== email) return null;
      const now = this.now();
      await this.resets.revokePending(user.id, now, tx);
      return this.resets.create({ userId: user.id, tokenHash: this.tokens.hash(rawToken), createdAt: now,
        expiresAt: new Date(now.getTime() + this.resetLifetimeMs) }, tx);
    });
    if (reset) {
      try { await this.emailSender.sendPasswordReset({ email, token: rawToken }); }
      catch {
        this.logger.warn('PASSWORD_RESET_DELIVERY_FAILED');
        await this.unitOfWork.run(`user:${user.id}`, (tx) => this.resets.revoke(reset.id, this.now(), tx));
      }
    }
    return { message: recoveryMessage };
  }
  async resetPassword({ token, newPassword }) {
    const hash = this.tokens.hash(token);
    const candidate = await this.resets.findByHash(hash);
    if (!candidate) throw invalidReset();
    const passwordHash = await this.passwords.hash(newPassword);
    await this.unitOfWork.run(`user:${candidate.userId}`, async (tx) => {
      const reset = await this.resets.findByHash(hash, tx);
      const now = this.now();
      if (!reset || reset.usedAt || reset.revokedAt || new Date(reset.expiresAt) <= now) throw invalidReset();
      const user = await this.users.findById(reset.userId, tx);
      if (!user?.active) throw invalidReset();
      const [consumed] = await this.resets.consume(reset.id, now, tx);
      if (consumed !== 1) throw invalidReset();
      await this.users.update(user.id, { passwordHash }, tx);
      await this.users.incrementVersion(user.id, tx);
      await this.resets.revokePending(user.id, now, tx);
    });
    return { message: 'Contraseña restablecida. Iniciá sesión nuevamente.' };
  }
}
module.exports = AuthService;
