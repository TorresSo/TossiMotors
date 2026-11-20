const AppError = require('../errors/app-error');
const publicUser = require('../serializers/user');

class UserService {
  constructor({ users, resets, unitOfWork, passwords, now = () => new Date() }) {
    Object.assign(this, { users, resets, unitOfWork, passwords, now });
  }
  async current(actor, tx) {
    const user = await this.users.findById(actor.id, tx);
    if (!user?.active || user.tokenVersion !== actor.tokenVersion) throw new AppError(401, 'UNAUTHENTICATED', 'Autenticación requerida.');
    return user;
  }
  async getMe(actor) { return publicUser(await this.current(actor)); }
  async updateMe(actor, data) {
    return this.unitOfWork.run(`user:${actor.id}`, async (tx) => {
      const user = await this.current(actor, tx);
      const emailChanged = data.email !== undefined && data.email !== user.email;
      if (emailChanged) {
        if (!data.currentPassword) throw new AppError(422, 'VALIDATION_ERROR', 'Se requiere currentPassword para cambiar email.');
        if (!await this.passwords.verify(data.currentPassword, user.passwordHash)) throw new AppError(401, 'INVALID_CREDENTIALS', 'Contraseña actual incorrecta.');
        const existing = await this.users.findByEmail(data.email, tx);
        if (existing && existing.id !== user.id) throw new AppError(409, 'EMAIL_IN_USE', 'El email ya está registrado.');
      }
      const changes = Object.fromEntries(['name', 'surname', 'email', 'phone'].filter((key) => data[key] !== undefined).map((key) => [key, data[key]]));
      let updated = await this.users.update(user.id, changes, tx);
      if (emailChanged) {
        updated = await this.users.incrementVersion(user.id, tx);
        await this.resets.revokePending(user.id, this.now(), tx);
      }
      return { ...publicUser(updated), reauthenticationRequired: emailChanged };
    });
  }
}
module.exports = UserService;
