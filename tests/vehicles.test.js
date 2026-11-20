const request = require('supertest');
const fixture = require('./helpers/vehicle-fixture');

const valid = () => ({ categoryId: 1, brand: 'Toyota', model: 'Corolla', version: 'XEI', year: 2026, condition: 'ZERO_KM', price: '32000000.00', description: 'Confort y seguridad', fuelType: 'Nafta', transmission: 'Automática', mileage: 0, images: [{ imageUrl: 'https://example.test/front.jpg' }, { imageUrl: 'https://example.test/back.jpg' }] });
let f;
beforeEach(async () => { f = await fixture(); });
const create = (data = valid()) => request(f.app).post('/api/vehicles').set('Authorization', f.authorization).send(data);
const patch = (id, data, suffix = '') => request(f.app).patch(`/api/vehicles/${id}${suffix}`).set('Authorization', f.authorization).send(data);

test('alta, detalle, edición y borrado; nombre, precio y galería con una principal', async () => {
  const row = (await create().expect(201)).body.data;
  expect(row).toMatchObject({ name: 'Toyota Corolla XEI', price: '32000000.00', available: true, active: true, category: { id: 1, name: 'Autos' } });
  expect(row.images.map((i) => [i.displayOrder, i.isPrimary])).toEqual([[0, true], [1, false]]);
  await request(f.app).get(`/api/vehicles/${row.id}`).expect(200);
  const updated = (await patch(row.id, { brand: '  Honda ', model: ' Civic  Sport ', version: null, price: '9999999999.99', images: [{ imageUrl: 'https://example.test/new.jpg' }] }).expect(200)).body.data;
  expect(updated).toMatchObject({ name: 'Honda Civic Sport', price: '9999999999.99', version: null });
  expect(updated.images).toHaveLength(1);
  f.vehicleState.queries.push({ id: 1, vehicleId: row.id, message: 'Conservar', status: 'PENDING' });
  await request(f.app).delete(`/api/vehicles/${row.id}`).set('Authorization', f.authorization).expect(204);
  expect(f.vehicleState.images).toEqual([]);
  expect(f.vehicleState.queries).toEqual([{ id: 1, vehicleId: null, message: 'Conservar', status: 'PENDING' }]);
  await request(f.app).get(`/api/vehicles/${row.id}`).expect(404);
});

test.each(['post', 'patch', 'delete'])('%s exige ADMIN antes de acceder al recurso', async (method) => {
  const url = method === 'post' ? '/api/vehicles' : '/api/vehicles/999';
  await request(f.app)[method](url).send({}).expect(401);
  await request(f.app)[method](url).set('Authorization', 'Bearer invalid').send({}).expect(401);
  f.state.users[0].role = 'VIEWER';
  await request(f.app)[method](url).set('Authorization', f.authorization).send({}).expect(403);
  expect(f.vehicles.findById).not.toHaveBeenCalled();
});

test.each(['/active', '/availability'])('cambio de estado %s exige ADMIN', async (suffix) => {
  await request(f.app).patch(`/api/vehicles/999${suffix}`).send({}).expect(401);
  f.state.users[0].role = 'VIEWER';
  await request(f.app).patch(`/api/vehicles/999${suffix}`).set('Authorization', f.authorization).send({}).expect(403);
  expect(f.vehicles.update).not.toHaveBeenCalled();
});

test('un rol distinto de ADMIN no obtiene una vista privada con JWT válido', async () => {
  const row = (await create({ ...valid(), active: false }).expect(201)).body.data;
  f.state.users[0].role = 'VIEWER';
  await request(f.app).get(`/api/vehicles/${row.id}`).set('Authorization', f.authorization).expect(404);
  await request(f.app).get('/api/admin/vehicles').set('Authorization', f.authorization).expect(403);
  expect((await request(f.app).get('/api/vehicles').set('Authorization', f.authorization).expect(200)).body.meta.total).toBe(0);
});

test('visibilidad pública por vehículo/categoría y consultas ADMIN de ambas rutas', async () => {
  const first = (await create().expect(201)).body.data;
  const hidden = (await create({ ...valid(), active: false }).expect(201)).body.data;
  expect((await request(f.app).get('/api/vehicles').expect(200)).body.meta.total).toBe(1);
  await request(f.app).get(`/api/vehicles/${hidden.id}`).expect(404);
  for (const base of ['/api/vehicles', '/api/admin/vehicles']) {
    expect((await request(f.app).get(base).set('Authorization', f.authorization).expect(200)).body.meta.total).toBe(2);
    await request(f.app).get(`${base}/${hidden.id}`).set('Authorization', f.authorization).expect(200);
  }
  await request(f.app).get('/api/admin/vehicles').expect(401);
  await request(f.app).get('/api/vehicles').set('Authorization', 'Bearer invalid').expect(401);
  f.vehicleState.categories[0].active = false;
  await request(f.app).get(`/api/vehicles/${first.id}`).expect(404);
  expect((await request(f.app).get('/api/vehicles').expect(200)).body.data).toEqual([]);
  expect(f.vehicleState.vehicles[0].active).toBe(true);
});

test('activación y disponibilidad independientes; filtros ADMIN', async () => {
  const row = (await create().expect(201)).body.data;
  await patch(row.id, { available: false }, '/availability').expect(200);
  await request(f.app).get(`/api/vehicles/${row.id}`).expect(200);
  expect((await request(f.app).get('/api/vehicles?available=false').expect(200)).body.meta.total).toBe(1);
  await patch(row.id, { active: false }, '/active').expect(200);
  await request(f.app).get(`/api/vehicles/${row.id}`).expect(404);
  expect((await request(f.app).get('/api/vehicles?active=false').set('Authorization', f.authorization).expect(200)).body.meta.total).toBe(1);
  await request(f.app).get('/api/vehicles?active=false').expect(422);
  await patch(row.id, { active: true }, '/active').expect(200);
  expect((await request(f.app).get(`/api/vehicles/${row.id}`).expect(200)).body.data.available).toBe(false);
});

test.each(['Toyota Corolla XEI', 'Toyota', 'Corolla', 'XEI', 'seguridad', '100%_[literal]'])('búsqueda en nombre/componentes/descripción: %s', async (q) => {
  await create({ ...valid(), description: 'Confort seguridad 100%_[literal]' }).expect(201);
  await create({ ...valid(), brand: 'Ford', model: 'Focus', version: null, description: 'Otra publicación' }).expect(201);
  const result = await request(f.app).get('/api/vehicles').query({ q }).expect(200);
  expect(result.body.meta.total).toBe(1);
});

test('filtros combinados, paginación, total y orden estable', async () => {
  await create({ ...valid(), categoryId: 2, condition: 'USED', price: '1.00' }).expect(201);
  await create({ ...valid(), categoryId: 2, condition: 'USED', price: '2.00' }).expect(201);
  await create().expect(201);
  const result = await request(f.app).get('/api/vehicles').query({ q: 'Corolla', categoryId: 2, condition: 'USED', available: true, page: 2, limit: 1, sortBy: 'price', sortOrder: 'desc' }).expect(200);
  expect(result.body.meta).toEqual({ page: 2, limit: 1, total: 2 });
  expect(result.body.data[0].price).toBe('1.00');
  const empty = await request(f.app).get('/api/vehicles?page=100').expect(200);
  expect(empty.body.data).toEqual([]);
  expect(empty.body.meta.total).toBe(3);
  expect((await request(f.app).get('/api/vehicles?categoryId=999').expect(200)).body.meta.total).toBe(0);
});

test('categoría existente/activa; conserva asignación inactiva sin admitir reasignación', async () => {
  await create({ ...valid(), categoryId: 999 }).expect(422);
  await create({ ...valid(), categoryId: 3 }).expect(409);
  const row = (await create().expect(201)).body.data;
  await patch(row.id, { categoryId: 999 }).expect(422);
  await patch(row.id, { categoryId: 3 }).expect(409);
  f.vehicleState.categories[0].active = false;
  await patch(row.id, { categoryId: 1, description: 'Conservar asignación' }).expect(200);
  await patch(row.id, { categoryId: 2 }).expect(200);
});

test.each([
  { brand: '' }, { model: null }, { version: 5 }, { year: 0 }, { year: 10000 }, { year: 2026.5 }, { year: '2026' },
  { price: '-1.00' }, { price: 1 }, { price: '1.001' }, { price: '10000000000.00' }, { price: '01.00' },
  { mileage: -1 }, { mileage: 2147483648 }, { condition: 'used' }, { categoryId: '1' },
  { active: 'true' }, { available: null }, { name: 'Libre' }, { featured: true }, { id: 55 },
  { images: [] }, { images: null }, { images: [null] }, { images: [{ imageUrl: 'http://example.test/a' }] },
  { images: [{ imageUrl: 'https:example.test/a' }] }, { images: [{ imageUrl: 'https:/example.test/a' }] },
  { images: [{ imageUrl: 'https://user:pass@example.test/a' }] }, { images: [{ imageUrl: 'file:///a' }] },
  { images: [{ imageUrl: 'https://example.test/a', isPrimary: true }] },
  { images: [{ imageUrl: 'https://example.test/a', displayOrder: 5 }] },
  { images: Array.from({ length: 51 }, () => ({ imageUrl: 'https://example.test/a' })) },
])('rechazo antes del service y sin escritura: %j', async (change) => {
  const result = await create({ ...valid(), ...change }).expect(422);
  expect(result.body.error.code).toBe('VALIDATION_ERROR');
  expect(f.unitOfWork.run).not.toHaveBeenCalled();
  expect(f.vehicleState.vehicles).toEqual([]);
});

test.each(['page=0', 'limit=101', 'limit=1&limit=2', 'categoryId=-1', 'condition=NEW', 'available=1', 'sortBy=price;DROP TABLE Vehicles', 'sortOrder=sideways', 'unknown=1', 'page=2147483647&limit=100', 'q=', 'q[x]=bad'])('query inválida: %s', async (query) => {
  await request(f.app).get(`/api/vehicles?${query}`).expect(422);
  expect(f.vehicles.list).not.toHaveBeenCalled();
});

test('PATCH vacío, flags por ruta incorrecta, IDs, faltantes y DELETE con cuerpo', async () => {
  await create({ brand: 'Faltan campos' }).expect(422);
  const row = (await create().expect(201)).body.data;
  for (const data of [{}, { active: true }, { images: [] }]) await patch(row.id, data).expect(422);
  await patch(row.id, { active: 'false' }, '/active').expect(422);
  await patch(row.id, { available: true }, '/active').expect(422);
  await request(f.app).get('/api/vehicles/0').expect(422);
  await request(f.app).get('/api/vehicles/1e1').expect(422);
  await request(f.app).delete(`/api/vehicles/${row.id}`).set('Authorization', f.authorization).send({ extra: true }).expect(422);
  await patch(999, { brand: 'Ford' }).expect(404);
  await request(f.app).delete('/api/vehicles/999').set('Authorization', f.authorization).expect(404);
});

test('PATCH sin images conserva galería y reordenar/reemplazar asigna índices contiguos', async () => {
  const row = (await create().expect(201)).body.data;
  const same = (await patch(row.id, { price: '0.00', mileage: 0 }).expect(200)).body.data;
  expect(same.images).toEqual(row.images);
  const images = valid().images.reverse();
  const result = (await patch(row.id, { images }).expect(200)).body.data;
  expect(result.images.map((i) => i.imageUrl)).toEqual(images.map((i) => i.imageUrl));
  expect(result.images.map((i) => i.displayOrder)).toEqual([0, 1]);
});

test.each(['create', 'update'])('rollback del service si falla el repository después de escribir: %s', async (operation) => {
  let row;
  if (operation === 'update') row = (await create().expect(201)).body.data;
  const before = structuredClone(f.vehicleState);
  const original = f.vehicles[operation].getMockImplementation();
  f.vehicles[operation].mockImplementationOnce(async (...args) => { await original(...args); throw new Error('Detalle SQL secreto'); });
  const result = operation === 'create' ? await create().expect(500) : await patch(row.id, { brand: 'Cambio', images: [{ imageUrl: 'https://example.test/new' }] }).expect(500);
  expect(JSON.stringify(result.body)).not.toContain('secreto');
  expect(f.vehicleState).toEqual(before);
});

test('actualizaciones concurrentes mantienen una principal y una galería completa', async () => {
  const row = (await create().expect(201)).body.data;
  await Promise.all([patch(row.id, { images: [{ imageUrl: 'https://example.test/a' }] }).expect(200), patch(row.id, { images: valid().images }).expect(200)]);
  const result = (await request(f.app).get(`/api/vehicles/${row.id}`).expect(200)).body.data;
  expect(result.images.filter((i) => i.isPrimary)).toHaveLength(1);
  expect([1, 2]).toContain(result.images.length);
});
