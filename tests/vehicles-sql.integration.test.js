const request = require('supertest');
const { randomBytes } = require('node:crypto');
const { Op } = require('sequelize');
const { createApp } = require('../src/app');
const { createServices } = require('../src/container');
const { getConnection, closeConnection } = require('../src/database/connection');
const defineModels = require('../src/models');
const createTokens = require('../src/infrastructure/security/tokens');

const describeSql = process.env.RUN_SQL_VEHICLE_TESTS === '1' ? describe : describe.skip;
describeSql('Vehículos HTTP + Sequelize + SQL Server real', () => {
  let models, app, authorization, user, category, hiddenCategory;
  const suffix = randomBytes(8).toString('hex');
  const ownQueryIds = [];
  const payload = () => ({ categoryId: category.id, brand: 'SQL-Test', model: suffix, version: 'Demo', year: 2026, condition: 'USED', price: '9999999999.99', description: 'Literal 100%_[x]', fuelType: 'Nafta', transmission: 'Manual', mileage: 100, images: [{ imageUrl: `https://example.test/${suffix}/a` }, { imageUrl: `https://example.test/${suffix}/b` }] });
  const create = () => request(app).post('/api/vehicles').set('Authorization', authorization).send(payload());
  const patch = (id, changes) => request(app).patch(`/api/vehicles/${id}`).set('Authorization', authorization).send(changes);
  beforeAll(async () => {
    if (!/^TossiMotors_[A-Za-z0-9_]*test$/i.test(process.env.DB_NAME || '')) throw new Error('Se requiere una base exclusiva TossiMotors_vehicles_test con esquema instalado.');
    const sequelize = getConnection();
    models = defineModels(sequelize);
    await sequelize.authenticate();
    const config = { jwt: { secret: randomBytes(48).toString('hex'), issuer: 'sql-test', audience: 'sql-test', expiresIn: 3600 }, bcryptRounds: 4, resetLifetimeMs: 1200000, smtp: null };
    const services = createServices({ sequelize, config, emailSender: { sendPasswordReset: async () => {} } });
    app = createApp({ getServices: () => services });
    user = await models.User.create({ name: 'Prueba', surname: 'Vehículos', email: `vehicles-${suffix}@example.test`, phone: '123', passwordHash: await services.authService.passwords.hash('PruebaSegura123!') });
    authorization = `Bearer ${createTokens(config.jwt).sign(user)}`;
    category = await models.Category.create({ name: `Vehicles-${suffix}`, active: true });
    hiddenCategory = await models.Category.create({ name: `Hidden-${suffix}`, active: false });
  }, 30000);
  afterAll(async () => {
    try {
      if (models) {
        models.VehicleImage.removeHook('beforeCreate', 'vehicle-rollback-test');
        if (ownQueryIds.length) await models.Query.destroy({ where: { id: { [Op.in]: ownQueryIds } } });
        if (category) {
          await models.Vehicle.destroy({ where: { categoryId: category.id } });
          await category.destroy();
        }
        if (hiddenCategory) await hiddenCategory.destroy();
        if (user) await user.destroy();
      }
    } finally { await closeConnection(); }
  });

  test('CRUD, precio, filtros literales, visibilidad, galería y FK reales', async () => {
    const row = (await create().expect(201)).body.data;
    expect(row.price).toBe('9999999999.99');
    expect(row.images.map((i) => i.displayOrder)).toEqual([0, 1]);
    const listed = await request(app).get('/api/vehicles').query({ categoryId: category.id, q: '100%_[x]', condition: 'USED', available: true, sortBy: 'price', sortOrder: 'desc', limit: 1 }).expect(200);
    expect(listed.body.meta.total).toBe(1);
    expect(listed.body.data[0].id).toBe(row.id);
    const byName = await request(app).get('/api/vehicles').query({ q: row.name }).expect(200);
    expect(byName.body.data.some((v) => v.id === row.id)).toBe(true);
    await patch(row.id, { categoryId: hiddenCategory.id }).expect(409);
    const updated = await patch(row.id, { price: '0.01', images: [{ imageUrl: `https://example.test/${suffix}/new` }] }).expect(200);
    expect(updated.body.data.price).toBe('0.01');
    expect(await models.VehicleImage.count({ where: { vehicleId: row.id } })).toBe(1);
    await request(app).patch(`/api/vehicles/${row.id}/active`).set('Authorization', authorization).send({ active: false }).expect(200);
    await request(app).get(`/api/vehicles/${row.id}`).expect(404);
    await request(app).get(`/api/vehicles/${row.id}`).set('Authorization', authorization).expect(200);
    const query = await models.Query.create({ vehicleId: row.id, name: 'Prueba', email: 'test@example.test', subject: 'Conservar', message: 'No borrar' });
    ownQueryIds.push(query.id);
    await request(app).delete(`/api/vehicles/${row.id}`).set('Authorization', authorization).expect(204);
    await query.reload();
    expect(query.vehicleId).toBeNull();
    expect(query.message).toBe('No borrar');
    expect(await models.VehicleImage.count({ where: { vehicleId: row.id } })).toBe(0);
  }, 30000);

  test('rollback real del INSERT del vehículo si falla la segunda imagen', async () => {
    const before = await models.Vehicle.count({ where: { categoryId: category.id } });
    models.VehicleImage.addHook('beforeCreate', 'vehicle-rollback-test', (image) => {
      if (image.imageUrl === `https://example.test/${suffix}/b`) throw new Error('Fallo de imagen controlado');
    });
    try { await create().expect(500); }
    finally { models.VehicleImage.removeHook('beforeCreate', 'vehicle-rollback-test'); }
    expect(await models.Vehicle.count({ where: { categoryId: category.id } })).toBe(before);
    expect(await models.VehicleImage.count({ where: { imageUrl: { [Op.in]: payload().images.map((i) => i.imageUrl) } } })).toBe(0);
  }, 30000);

  test('rollback real de edición después del DELETE de imágenes', async () => {
    const row = (await create().expect(201)).body.data;
    const insert = jest.spyOn(models.VehicleImage, 'bulkCreate').mockRejectedValueOnce(new Error('Fallo de inserción controlado'));
    try { await patch(row.id, { brand: 'No persistir', images: [{ imageUrl: 'https://example.test/fail' }] }).expect(500); }
    finally { insert.mockRestore(); }
    const after = (await request(app).get(`/api/vehicles/${row.id}`).expect(200)).body.data;
    expect(after.brand).toBe(row.brand);
    expect(after.images).toEqual(row.images);
    const results = await Promise.all([patch(row.id, { images: payload().images }), patch(row.id, { images: [{ imageUrl: 'https://example.test/final' }] })]);
    expect(results.map((r) => r.status)).toEqual([200, 200]);
    const images = await models.VehicleImage.findAll({ where: { vehicleId: row.id }, order: [['displayOrder', 'ASC']] });
    expect(images.map((i) => i.displayOrder)).toEqual(images.map((_, index) => index));
  }, 30000);
});
