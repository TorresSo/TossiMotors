const request = require('supertest');
const { randomBytes } = require('node:crypto');
const { Op } = require('sequelize');
const { createApp } = require('../src/app');
const { createServices } = require('../src/container');
const { getConnection, closeConnection } = require('../src/database/connection');
const defineModels = require('../src/models');
const createTokens = require('../src/infrastructure/security/tokens');

const describeSql = process.env.RUN_SQL_CONTACT_TESTS === '1' ? describe : describe.skip;
describeSql('Consultas/institucional HTTP + Sequelize + SQL Server real', () => {
  let models, app, config, authorization, user, category, ownsBusiness = false;
  const suffix = randomBytes(8).toString('hex');
  const queryIds = [];
  const queryBody = { name: 'SQL Demo', email: `query-${suffix}@example.test`, subject: suffix, message: 'Mensaje que se conserva', phone: '123' };
  const businessBody = { businessName: `SQL-${suffix}`, description: 'Demo SQL', address: 'Dirección de prueba', phone: '123', email: 'info@example.test', openingHours: '9–18' };
  const authenticated = (method, path, body) => request(app)[method](path).set('Authorization', authorization).send(body);
  async function createQuery(body = queryBody) {
    const response = await request(app).post('/api/queries').send(body).expect(201);
    queryIds.push(response.body.data.id); return response.body.data;
  }
  beforeAll(async () => {
    if (!/^TossiMotors_[A-Za-z0-9_]*test$/i.test(process.env.DB_NAME || '')) throw new Error('Usar una base exclusiva de pruebas.');
    const sequelize = getConnection();
    models = defineModels(sequelize);
    await sequelize.authenticate();
    if (await models.BusinessInfo.count()) throw new Error('BusinessInfo debe estar vacío: usar base de pruebas sin seed. No se elimina información preexistente.');
    config = { jwt: { secret: randomBytes(48).toString('hex'), issuer: 'contact-test', audience: 'contact-test', expiresIn: 3600 }, bcryptRounds: 4, resetLifetimeMs: 1200000, smtp: null };
    const services = createServices({ sequelize, config, emailSender: { sendPasswordReset: async () => {} } });
    app = createApp({ getServices: () => services });
    user = await models.User.create({ name: 'Demo', surname: 'SQL', email: `contact-${suffix}@example.test`, phone: '123', passwordHash: await services.authService.passwords.hash('PruebaSegura123!') });
    authorization = `Bearer ${createTokens(config.jwt).sign(user)}`;
    category = await models.Category.create({ name: `Contact-${suffix}`, active: true });
  }, 30000);
  afterAll(async () => {
    try {
      if (models) {
        if (queryIds.length) await models.Query.destroy({ where: { id: { [Op.in]: queryIds } } });
        if (category) {
          await models.Vehicle.destroy({ where: { categoryId: category.id } });
          await models.Category.destroy({ where: { id: category.id } });
        }
        if (ownsBusiness) await models.BusinessInfo.destroy({ where: { id: 1, businessName: businessBody.businessName } });
        if (user) await models.User.destroy({ where: { id: user.id } });
      }
    } finally { await closeConnection(); }
  }, 30000);

  test('consulta pública, estados, filtros, rechazo y eliminación persistidos', async () => {
    const q = await createQuery();
    expect((await models.Query.findByPk(q.id)).status).toBe('PENDING');
    for (const status of ['PENDING', 'READ', 'ANSWERED']) {
      await authenticated('patch', `/api/queries/${q.id}/status`, { status }).expect(200);
      expect((await models.Query.findByPk(q.id)).status).toBe(status);
      const result = await authenticated('get', `/api/queries?status=${status}&limit=100`).expect(200);
      expect(result.body.data.some((row) => row.id === q.id)).toBe(true);
    }
    await request(app).post('/api/queries').send({ ...queryBody, status: 'READ' }).expect(400);
    expect(await models.Query.count({ where: { subject: suffix } })).toBe(1);
    await authenticated('delete', `/api/queries/${q.id}`).expect(204);
    expect(await models.Query.findByPk(q.id)).toBeNull();
    await authenticated('get', `/api/queries/${q.id}`).expect(404);
  }, 30000);

  test('consulta vinculada creada vía HTTP conserva datos tras FK SET NULL real', async () => {
    const vehicle = (await authenticated('post', '/api/vehicles', { categoryId: category.id, brand: 'SQL', model: suffix, year: 2026, condition: 'USED', price: '1.00', description: 'Demo', fuelType: 'Nafta', transmission: 'Manual', images: [{ imageUrl: 'https://example.test/sql.jpg' }] }).expect(201)).body.data;
    const q = await createQuery({ ...queryBody, vehicleId: vehicle.id });
    await authenticated('patch', `/api/queries/${q.id}/status`, { status: 'ANSWERED' }).expect(200);
    const before = (await models.Query.findByPk(q.id)).get({ plain: true });
    await authenticated('delete', `/api/vehicles/${vehicle.id}`).expect(204);
    const after = (await models.Query.findByPk(q.id)).get({ plain: true });
    expect(after).toEqual({ ...before, vehicleId: null });
    expect((await authenticated('get', `/api/queries/${q.id}`).expect(200)).body.data.vehicle).toBeNull();
  }, 30000);

  test('singleton concurrente, actualización y persistencia después de reconectar Sequelize', async () => {
    await request(app).get('/api/business').expect(404);
    const results = await Promise.all([authenticated('post', '/api/admin/business', businessBody), authenticated('post', '/api/admin/business', businessBody)]);
    ownsBusiness = results.some((r) => r.status === 201);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(await models.BusinessInfo.count()).toBe(1);
    await authenticated('patch', '/api/admin/business', { phone: '456' }).expect(200);
    expect((await models.BusinessInfo.findByPk(1)).phone).toBe('456');
    await closeConnection();
    const sequelize = getConnection();
    models = defineModels(sequelize);
    const services = createServices({ sequelize, config, emailSender: { sendPasswordReset: async () => {} } });
    app = createApp({ getServices: () => services });
    expect((await request(app).get('/api/business').expect(200)).body.data).toMatchObject({ id: 1, phone: '456', businessName: businessBody.businessName });
    expect(await models.BusinessInfo.count()).toBe(1);
  }, 30000);
});
