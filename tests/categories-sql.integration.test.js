const request = require('supertest');
const { randomBytes } = require('node:crypto');
const { Op } = require('sequelize');
const { createApp } = require('../src/app');
const { createServices } = require('../src/container');
const { getConnection, closeConnection } = require('../src/database/connection');
const defineModels = require('../src/models');
const createTokens = require('../src/infrastructure/security/tokens');
const describeSql = process.env.RUN_SQL_CATEGORY_TESTS === '1' ? describe : describe.skip;

describeSql('Categorías HTTP + Sequelize + SQL Server', () => {
  let app, models, authorization, user;
  const suffix = randomBytes(8).toString('hex');
  const ids = [];
  beforeAll(async () => {
    if (!/^TossiMotors_[A-Za-z0-9_]*test$/i.test(process.env.DB_NAME || '')) throw new Error('Se requiere base exclusiva de pruebas.');
    const sequelize = getConnection();
    models = defineModels(sequelize);
    await sequelize.authenticate();
    const config = { jwt: { secret: randomBytes(48).toString('hex'), issuer: 'sql-test', audience: 'sql-test', expiresIn: 3600 }, bcryptRounds: 4, resetLifetimeMs: 1200000, smtp: null };
    const services = createServices({ sequelize, config, emailSender: { sendPasswordReset: async () => {} } });
    app = createApp({ getServices: () => services });
    user = await models.User.create({ name: 'Prueba', surname: 'Categorías', email: `categories-${suffix}@example.test`, phone: '123', passwordHash: await services.authService.passwords.hash('PruebaSegura123!') });
    authorization = `Bearer ${createTokens(config.jwt).sign(user)}`;
  }, 30000);
  afterAll(async () => {
    try {
      if (models && ids.length) {
        await models.Vehicle.destroy({ where: { categoryId: { [Op.in]: ids } } });
        await models.Category.destroy({ where: { id: { [Op.in]: ids } } });
      }
      if (user) await user.destroy();
    } finally { await closeConnection(); }
  });
  const create = (name) => request(app).post('/api/admin/categories').set('Authorization', authorization).send({ name });
  test('persistencia, unicidad CI, visibilidad integrada y FK al borrar', async () => {
    const row = (await create(`  Category-${suffix}  `).expect(201)).body.data;
    ids.push(row.id);
    expect((await models.Category.findByPk(row.id)).name).toBe(`Category-${suffix}`);
    await create(`CATEGORY-${suffix}`).expect(409);
    const vehicle = (await request(app).post('/api/vehicles').set('Authorization', authorization).send({ categoryId: row.id, brand: 'Prueba', model: suffix, year: 2026, condition: 'USED', price: '1.00', description: 'Temporal', fuelType: 'Nafta', transmission: 'Manual', images: [{ imageUrl: 'https://example.test/demo' }] }).expect(201)).body.data;
    await request(app).patch(`/api/admin/categories/${row.id}`).set('Authorization', authorization).send({ active: false, description: 'Modificada' }).expect(200);
    expect((await models.Category.findByPk(row.id)).description).toBe('Modificada');
    await request(app).get(`/api/vehicles/${vehicle.id}`).expect(404);
    expect((await models.Vehicle.findByPk(vehicle.id)).active).toBe(true);
    await request(app).delete(`/api/admin/categories/${row.id}`).set('Authorization', authorization).expect(409);
    await request(app).delete(`/api/vehicles/${vehicle.id}`).set('Authorization', authorization).expect(204);
    await request(app).delete(`/api/admin/categories/${row.id}`).set('Authorization', authorization).expect(204);
    expect(await models.Category.findByPk(row.id)).toBeNull();
  }, 30000);
  test('dos altas concurrentes del mismo nombre producen exactamente un 201', async () => {
    const results = await Promise.all([create(`Concurrent-${suffix}`), create(`Concurrent-${suffix}`)]);
    for (const result of results) if (result.status === 201) ids.push(result.body.data.id);
    expect(results.map((result) => result.status).sort()).toEqual([201, 409]);
    expect(await models.Category.count({ where: { name: `Concurrent-${suffix}` } })).toBe(1);
  }, 30000);
});
