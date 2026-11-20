const { randomBytes } = require('node:crypto');
const bcrypt = require('bcrypt');
const { readAuthConfig } = require('../src/config/auth');
const createPasswords = require('../src/infrastructure/security/passwords');
const createTokens = require('../src/infrastructure/security/tokens');

test('JWT exige secreto externo y fija política aprobada', () => {
  expect(() => readAuthConfig({})).toThrow('JWT_SECRET');
  expect(() => readAuthConfig({ JWT_SECRET: 'corto' })).toThrow('JWT_SECRET');
  const config = readAuthConfig({ JWT_SECRET: randomBytes(48).toString('hex') });
  expect(config.bcryptRounds).toBe(12);
  expect(config.jwt.expiresIn).toBe(3600);
  expect(config.resetLifetimeMs).toBe(1200000);
  expect(config.smtp).toBeNull();
});
test('adaptador real bcrypt usa coste 12 y verifica correctamente', async () => {
  const passwords = createPasswords();
  const hash = await passwords.hash('ContraseñaSegura123!');
  expect(bcrypt.getRounds(hash)).toBe(12);
  expect(await passwords.verify('ContraseñaSegura123!', hash)).toBe(true);
  expect(await passwords.verify('incorrecta', hash)).toBe(false);
});
test.each([{ SMTP_HOST: 'mail.example.com', SMTP_FROM: 'inválido' }, { SMTP_PORT: '587' }, { SMTP_HOST: 'mail.example.com', SMTP_FROM: 'test@example.com', SMTP_USER: 'sin-password' }])('rechaza SMTP incompleto, caso %#', (smtp) => {
  expect(() => readAuthConfig({ JWT_SECRET: randomBytes(48).toString('hex'), ...smtp })).toThrow('SMTP');
});
test('rechaza JWT firmado sin expiración', () => {
  const config = { secret: randomBytes(48).toString('hex'), issuer: 'test', audience: 'test', expiresIn: 3600 };
  const raw = require('jsonwebtoken').sign({ tokenVersion: 0 }, config.secret, { subject: '1', issuer: 'test', audience: 'test' });
  expect(() => createTokens(config).verify(raw)).toThrow();
});
