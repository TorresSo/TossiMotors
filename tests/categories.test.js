const request = require('supertest');
const { ForeignKeyConstraintError, UniqueConstraintError } = require('sequelize');
const fixture = require('./helpers/category-fixture');
let f;
beforeEach(async () => { f = await fixture(); });
const create = (body) => request(f.app).post('/api/admin/categories').set('Authorization', f.authorization).send(body);
const patch = (id, body) => request(f.app).patch(`/api/admin/categories/${id}`).set('Authorization', f.authorization).send(body);
const remove = (id) => request(f.app).delete(`/api/admin/categories/${id}`).set('Authorization', f.authorization);

test('CRUD E08–E12, normalización, defaults, proyección y omisiones de PATCH', async () => {
  const row = (await create({ name: '  Camiones  ', description: '  Demo  ' }).expect(201)).body.data;
  expect(row).toMatchObject({ name: 'Camiones', description: 'Demo', active: true });
  const changed = (await patch(row.id, { description: null, active: false }).expect(200)).body.data;
  expect(changed).toMatchObject({ id: row.id, name: 'Camiones', description: null, active: false, createdAt: row.createdAt });
  expect((await request(f.app).get('/api/categories').expect(200)).body.data.map((c) => c.id)).toEqual([1, 2]);
  const admin = await request(f.app).get('/api/admin/categories').set('Authorization', f.authorization).expect(200);
  expect(admin.body.data.map((c) => c.id)).toEqual([1, 2, 3, row.id]);
  await remove(row.id).expect(204);
  await remove(row.id).expect(404);
  await patch(row.id, { name: 'Ausente' }).expect(404);
});

test('duplicados en alta/edición, incluyendo mayúsculas; permite conservar el nombre propio', async () => {
  await create({ name: ' autos ' }).expect(409);
  await patch(2, { name: 'AUTOS' }).expect(409);
  await patch(1, { name: 'Autos' }).expect(200);
  expect(f.vehicleState.categories).toHaveLength(3);
});

test('categoría oculta conserva vehículos; borrado ocupado 409 y vacío 204', async () => {
  const vehicle = (await request(f.app).post('/api/vehicles').set('Authorization', f.authorization).send({
    categoryId: 1, brand: 'Toyota', model: 'Demo', year: 2026, condition: 'USED', price: '1.00',
    description: 'Demo', fuelType: 'Nafta', transmission: 'Manual', images: [{ imageUrl: 'https://example.test/a' }],
  }).expect(201)).body.data;
  await remove(1).expect(409);
  f.vehicleState.vehicles[0].active = false;
  await remove(1).expect(409);
  expect(f.vehicleState.vehicles).toHaveLength(1);
  f.vehicleState.vehicles[0].active = true;
  await patch(1, { active: false }).expect(200);
  await request(f.app).get(`/api/vehicles/${vehicle.id}`).expect(404);
  expect(f.vehicleState.vehicles[0].active).toBe(true);
  await remove(1).expect(409);
  await patch(1, { active: true }).expect(200);
  await request(f.app).get(`/api/vehicles/${vehicle.id}`).expect(200);
  await request(f.app).delete(`/api/vehicles/${vehicle.id}`).set('Authorization', f.authorization).expect(204);
  await remove(1).expect(204);
});

test.each([{}, { name: '' }, { name: null }, { name: 'x'.repeat(81) }, { name: 'A', active: 'true' },
  { name: 'A', description: 123 }, { name: 'A', description: 'x'.repeat(501) },
  ...['id', 'role', 'createdAt', 'updatedAt', '__proto__'].map((key) => JSON.parse(`{"name":"A","${key}":1}`)),
])('entrada inválida sin llegar al service: %j', async (body) => {
  await create(body).expect(422);
  expect(f.unitOfWork.run).not.toHaveBeenCalled();
});

test('parámetros, PATCH vacío, body en GET/DELETE y query inesperada se rechazan', async () => {
  await patch(1, {}).expect(422);
  for (const id of ['0', '-1', '1e1', '2147483648']) await patch(id, { name: 'A' }).expect(422);
  await request(f.app).get('/api/categories?active=false').expect(422);
  await request(f.app).get('/api/categories').send({ id: 1 }).expect(422);
  await remove(1).send({ name: 'A' }).expect(422);
  expect(f.unitOfWork.run).not.toHaveBeenCalled();
});

test.each(['unique', 'foreignKey'])('carrera SQL %s devuelve 409 seguro', async (kind) => {
  if (kind === 'unique') f.categories.create.mockRejectedValueOnce(new UniqueConstraintError({ message: 'SQL secreto' }));
  else f.categories.delete.mockRejectedValueOnce(new ForeignKeyConstraintError({ message: 'SQL secreto' }));
  const result = await (kind === 'unique' ? create({ name: 'Nueva' }) : remove(1)).expect(409);
  expect(JSON.stringify(result.body)).not.toMatch(/SQL|secreto/);
  expect(f.vehicleState.categories).toHaveLength(3);
});

test('fallo de escritura revierte la categoría y no se oculta el 500', async () => {
  const original = f.categories.update.getMockImplementation();
  f.categories.update.mockImplementationOnce(async (...args) => { await original(...args); throw new Error('interno'); });
  await patch(1, { name: 'No persistir' }).expect(500);
  expect(f.vehicleState.categories[0].name).toBe('Autos');
});
