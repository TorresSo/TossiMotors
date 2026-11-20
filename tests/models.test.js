const { Sequelize, DataTypes } = require('sequelize');
const defineModels = require('../src/models');
const { assertVehicleImages } = require('../src/services/vehicle-rules');
const sequelize = new Sequelize('unit', 'unit', 'dummy', { dialect: 'mssql', logging: false });
const models = defineModels(sequelize);
const dates = { createdAt: new Date(), updatedAt: new Date() };
const image = { imageUrl: 'https://example.com/vehicle.png', ...dates };
const vehicleData = {
  categoryId: 1, brand: 'Toyota', model: 'Corolla', version: 'XEI', year: 2026,
  condition: 'ZERO_KM', price: '42000000.00', description: 'Demostración', fuelType: 'Nafta',
  transmission: 'Automática', images: [image], ...dates,
};
const vehicle = (overrides = {}) => models.Vehicle.build({ ...vehicleData, ...overrides }, { include: [{ model: models.VehicleImage, as: 'images' }] });
afterAll(() => sequelize.close());

test('define una sola vez siete modelos con esquema y tablas explícitos', () => {
  expect(defineModels(sequelize)).toBe(models);
  expect(Object.keys(models).sort()).toEqual(['BusinessInfo', 'Category', 'PasswordResetToken', 'Query', 'User', 'Vehicle', 'VehicleImage']);
  for (const model of Object.values(models)) expect(model.getTableName().schema).toBe('dbo');
});
test('asociaciones y acciones de borrado correctas', () => {
  expect(models.Vehicle.rawAttributes.categoryId.onDelete).toBe('NO ACTION');
  expect(models.Query.rawAttributes.vehicleId).toMatchObject({ allowNull: true, onDelete: 'SET NULL' });
  expect(models.VehicleImage.rawAttributes.vehicleId.onDelete).toBe('CASCADE');
  expect(models.PasswordResetToken.rawAttributes.userId.onDelete).toBe('CASCADE');
  expect(models.Vehicle.associations.images.associationType).toBe('HasMany');
});
test('nombre obligatorio derivado y precio decimal sin redondeo', async () => {
  const item = vehicle({ version: '  XEI  ', price: '9999999999.99' });
  await expect(item.validate()).resolves.toBe(item);
  expect(item.name).toBe('Toyota Corolla XEI');
  expect(item.price).toBe('9999999999.99');
  expect(models.Vehicle.rawAttributes.name.type).toBeInstanceOf(DataTypes.VIRTUAL);
  expect(vehicle({ version: '' }).name).toBe('Toyota Corolla');
  expect(() => item.set('name', 'Otro')).toThrow('derivado');
});
test.each([{ price: '-1' }, { price: '10000000000.00' }, { price: '1.001' }, { mileage: -1 }, { condition: 'NEW' }, { year: 0 }, { brand: ' ' }])('rechaza vehículo inválido %j', async (overrides) => {
  await expect(vehicle(overrides).validate()).rejects.toThrow();
});
test('rechaza alta sin imagen y creación sin transacción/inclusión', async () => {
  await expect(models.Vehicle.runHooks('beforeCreate', vehicle({ images: [] }), {})).rejects.toThrow('imagen');
  await expect(models.Vehicle.runHooks('beforeCreate', vehicle(), {})).rejects.toThrow('transacción');
  await expect(models.Vehicle.runHooks('beforeBulkCreate', [])).rejects.toThrow('individual');
});
test.each([
  { images: [] },
  { images: [{ imageUrl: 'http://example.com/a.png' }] },
  { images: [{ imageUrl: 'https:example.com/a.png' }] },
  { images: [{ imageUrl: 'https:/example.com/a.png' }] },
  { images: [{ imageUrl: 'https://user:secret@example.com/a.png' }] },
])('regla de imagen HTTPS, caso %#', ({ images }) => expect(() => assertVehicleImages(images)).toThrow());

test('modelo de imagen rechaza URL abreviada antes de alcanzar el CHECK SQL', async () => {
  const item = models.VehicleImage.build({ vehicleId: 1, imageUrl: 'https:example.com/a.png', ...dates });
  await expect(item.validate()).rejects.toThrow('URL HTTPS');
});
test('restricciones de usuarios, categoría e institucional', async () => {
  const user = models.User.build({ name: 'Ana', surname: 'Demo', email: ' ANA@EXAMPLE.COM ', phone: '123', passwordHash: 'hash-only-test', ...dates });
  await expect(user.validate()).resolves.toBe(user);
  expect(user.email).toBe('ana@example.com');
  expect(user.toJSON().passwordHash).toBeUndefined();
  user.role = 'CLIENTE';
  await expect(user.validate()).rejects.toThrow();
  expect(models.User.rawAttributes.email.unique).toBeTruthy();
  expect(models.Category.rawAttributes.name.unique).toBeTruthy();
  const business = models.BusinessInfo.build({ id: 2, businessName: 'Test', description: 'Test', address: 'Test', phone: '123', email: 'test@example.com', openingHours: '9-18', ...dates });
  await expect(business.validate()).rejects.toThrow();
});
test('consulta admite vehículo nulo y sólo estados aprobados', async () => {
  const query = models.Query.build({ vehicleId: null, name: 'Ana', email: 'ana@example.com', subject: 'Consulta', message: 'Prueba', ...dates });
  await expect(query.validate()).resolves.toBe(query);
  expect(query.status).toBe('PENDING');
  query.status = 'OTHER';
  await expect(query.validate()).rejects.toThrow();
});
test('token con hash y vencimiento válidos, sin exponer hash', async () => {
  const token = models.PasswordResetToken.build({ userId: 1, tokenHash: 'a'.repeat(64), createdAt: new Date('2026-01-01T00:00:00Z'), expiresAt: new Date('2026-01-01T00:20:00Z') });
  await expect(token.validate()).resolves.toBe(token);
  expect(token.toJSON().tokenHash).toBeUndefined();
  token.expiresAt = token.createdAt;
  await expect(token.validate()).rejects.toThrow('posterior');
});
