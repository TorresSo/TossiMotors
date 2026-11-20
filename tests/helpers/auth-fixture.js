const { randomBytes } = require('node:crypto');
const { createApp } = require('../../src/app');
const AuthService = require('../../src/services/auth-service');
const UserService = require('../../src/services/user-service');
const createPasswords = require('../../src/infrastructure/security/passwords');
const createTokens = require('../../src/infrastructure/security/tokens');
const AppError = require('../../src/errors/app-error');

// Sustitutos explícitos de persistencia. No simulan pruebas del dialecto SQL.
function fixture() {
  const state = { users: [], resets: [], emails: [] };
  let clock = new Date();
  let tail = Promise.resolve();
  const copy = (value) => value ? structuredClone(value) : null;
  const unitOfWork = { run: (resource, callback) => {
    const run = tail.then(async () => {
      const before = copy({ users: state.users, resets: state.resets });
      try { return await callback({ resource }); }
      catch (error) { state.users = before.users; state.resets = before.resets; throw error; }
    });
    tail = run.catch(() => {});
    return run;
  } };
  const users = {
    count: async () => state.users.length,
    findByEmail: async (email) => copy(state.users.find((u) => u.email === email)),
    findById: async (id) => copy(state.users.find((u) => u.id === id)),
    create: async (data) => {
      if (state.users.some((u) => u.email === data.email)) throw new AppError(409, 'CONFLICT', 'Email duplicado.');
      const user = { ...data, id: state.users.length + 1, createdAt: clock, updatedAt: clock };
      state.users.push(user); return copy(user);
    },
    update: async (id, data) => {
      if (data.email && state.users.some((u) => u.id !== id && u.email === data.email)) throw new AppError(409, 'CONFLICT', 'Email duplicado.');
      const user = state.users.find((u) => u.id === id);
      Object.assign(user, data, { updatedAt: clock }); return copy(user);
    },
    incrementVersion: async (id) => { const user = state.users.find((u) => u.id === id); user.tokenVersion++; return copy(user); },
  };
  const resets = {
    findByHash: async (hash) => copy(state.resets.find((r) => r.tokenHash === hash)),
    create: async (data) => { const row = { ...data, id: state.resets.length + 1, usedAt: null, revokedAt: null }; state.resets.push(row); return copy(row); },
    revokePending: async (userId, now) => { state.resets.filter((r) => r.userId === userId && !r.usedAt && !r.revokedAt).forEach((r) => { r.revokedAt = now; }); },
    revoke: async (id, now) => { const row = state.resets.find((r) => r.id === id); if (!row.usedAt && !row.revokedAt) row.revokedAt = now; },
    consume: async (id, now) => { const row = state.resets.find((r) => r.id === id); if (row.usedAt || row.revokedAt) return [0]; row.usedAt = now; return [1]; },
  };
  const jwtConfig = { secret: randomBytes(48).toString('hex'), issuer: 'test-api', audience: 'test-admin', expiresIn: 3600 };
  const tokens = createTokens(jwtConfig);
  const passwords = createPasswords(4); // Sólo pruebas; producción usa 12.
  const emailSender = { sendPasswordReset: jest.fn(async (message) => { state.emails.push(message); }) };
  const shared = { users, resets, unitOfWork, passwords, now: () => clock };
  const services = {
    authService: new AuthService({ ...shared, tokens, emailSender, resetLifetimeMs: 20 * 60 * 1000, logger: { warn: jest.fn() } }),
    userService: new UserService(shared),
  };
  return { app: createApp({ getServices: () => services }), services, state, users, resets, emailSender, passwords, tokens, jwtConfig,
    advance: (ms) => { clock = new Date(clock.getTime() + ms); } };
}
module.exports = fixture;
