const request = require('supertest');
const { randomBytes } = require('node:crypto');
const { Op } = require('sequelize');
const { createApp } = require('../src/app');
const { createServices } = require('../src/container');
const { getConnection, closeConnection } = require('../src/database/connection');
const defineModels = require('../src/models');

// Activación expresa y base exclusiva: nunca limpiar una base del proyecto.
const describeSql = process.env.RUN_SQL_AUTH_TESTS === '1' ? describe : describe.skip;
describeSql('HTTP + repositories + transacciones Sequelize sobre SQL Server real', () => {
  let sequelize;
  let models;
  let app;
  const suffix = randomBytes(8).toString('hex');
  const testEmails = [`admin-${suffix}@example.test`, `otro-${suffix}@example.test`];
  const mail = [];
  const data = { name: 'Prueba', surname: 'Integración', email: testEmails[0], phone: '1234567', password: 'ContraseñaSegura123!' };
  beforeAll(async () => {
    if (!/^TossiMotors_[A-Za-z0-9_]*test$/i.test(process.env.DB_NAME || '')) throw new Error('Se requiere DB_NAME=TossiMotors_auth_test con el esquema instalado y sin usuarios.');
    sequelize = getConnection();
    models = defineModels(sequelize);
    await sequelize.authenticate();
    if (await models.User.count()) throw new Error('La prueba de primer registro requiere una base de pruebas sin usuarios. No se eliminaron datos existentes.');
    const services = createServices({ sequelize, config: {
      jwt: { secret: randomBytes(48).toString('hex'), issuer: 'sql-test', audience: 'sql-test', expiresIn: 3600 },
      bcryptRounds: 4, resetLifetimeMs: 1200000, smtp: null,
    }, emailSender: { sendPasswordReset: async (message) => { mail.push(message); } } });
    app = createApp({ getServices: () => services });
  }, 30000);
  afterAll(async () => {
    try {
      if (models && sequelize) {
        // Sólo filas propias de esta ejecución, identificadas por emails aleatorios.
        await models.User.destroy({ where: { email: { [Op.in]: testEmails } } });
      }
    } finally { await closeConnection(); }
  });

  test('concurrencia, perfil, invalidación, recuperación y persistencia reales', async () => {
    const results = await Promise.all([
      request(app).post('/api/auth/register').send(data),
      request(app).post('/api/auth/register').send(data),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    const login = () => request(app).post('/api/auth/login').send({ email: data.email, password: data.password });
    const token = (await login().expect(200)).body.data.accessToken;
    await request(app).post('/api/admin/users').set('Authorization', `Bearer ${token}`).send(data).expect(409);
    await request(app).post('/api/admin/users').set('Authorization', `Bearer ${token}`).send({ ...data, email: testEmails[1] }).expect(201);
    await request(app).patch('/api/users/me').set('Authorization', `Bearer ${token}`).send({ name: 'Actualizada' }).expect(200);
    const user = await models.User.unscoped().findOne({ where: { email: data.email } });
    expect(user.name).toBe('Actualizada');
    expect(user.passwordHash).toMatch(/^\$2[ab]\$/);
    await request(app).post('/api/auth/logout').set('Authorization', `Bearer ${token}`).expect(204);
    await request(app).get('/api/users/me').set('Authorization', `Bearer ${token}`).expect(401);
    await request(app).post('/api/auth/forgot-password').send({ email: data.email }).expect(202);
    const raw = mail[0].token;
    const row = await models.PasswordResetToken.unscoped().findOne({ where: { userId: user.id } });
    expect(row.tokenHash).not.toBe(raw);
    const reset = () => request(app).post('/api/auth/reset-password').send({ token: raw, newPassword: 'OtraContraseñaSegura123!' });
    const resets = await Promise.all([reset(), reset()]);
    expect(resets.map((r) => r.status).sort()).toEqual([200, 400]);
    await login().expect(401);
    await request(app).post('/api/auth/login').send({ email: data.email, password: 'OtraContraseñaSegura123!' }).expect(200);
    await user.reload();
    await row.reload();
    expect(user.tokenVersion).toBe(2);
    expect(row.usedAt).not.toBeNull();
  }, 30000);
});
