const request = require('supertest');
const fixture = require('./helpers/contact-fixture');
const { createApp } = require('../src/app');
const valid = () => ({ businessName: ' Tossi Motors ', description: 'Concesionaria', address: 'Calle de prueba 123', phone: '+54 11 1234', email: ' INFO@example.test ', openingHours: 'Lunes a viernes 9–18' });
let f;
beforeEach(async () => { f = await fixture(); });
const write = (method, body) => request(f.app)[method]('/api/admin/business').set('Authorization', f.authorization).send(body);

test('contrato aprobado: GET/PATCH inicial 404, POST 201, segundo POST 409', async () => {
  await request(f.app).get('/api/business').expect(404);
  await write('patch', { phone: '123' }).expect(404);
  const result = await write('post', valid()).expect(201);
  expect(result.body.data).toMatchObject({ id: 1, businessName: 'Tossi Motors', email: 'info@example.test', whatsapp: null, instagram: null });
  await write('post', valid()).expect(409);
  expect(f.businessInfo.create).toHaveBeenCalledTimes(1);
  const read = await request(f.app).get('/api/business').expect(200);
  expect(read.body.data).toEqual(result.body.data);
});

test('PATCH conserva id/createdAt/omisiones, permite null opcional y lectura desde otra app', async () => {
  const row = (await write('post', { ...valid(), instagram: '@tossi', whatsapp: '123' }).expect(201)).body.data;
  const updated = (await write('patch', { description: 'Nuevo texto', instagram: null }).expect(200)).body.data;
  expect(updated).toMatchObject({ id: 1, createdAt: row.createdAt, businessName: row.businessName, description: 'Nuevo texto', instagram: null, whatsapp: '123' });
  const anotherApp = createApp({ getServices: () => f.services });
  expect((await request(anotherApp).get('/api/business').expect(200)).body.data).toEqual(updated);
  expect(f.businessInfo.create).toHaveBeenCalledTimes(1);
  // El fixture comprueba estado entre peticiones/apps, no persistencia SQL o reinicio del proceso.
});

test('dos altas concurrentes sólo crean una fila; ediciones parciales conservan ambos cambios', async () => {
  const results = await Promise.all([write('post', valid()), write('post', valid())]);
  expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
  await Promise.all([write('patch', { phone: '456' }).expect(200), write('patch', { address: 'Otra dirección' }).expect(200)]);
  expect(f.vehicleState.businessInfo).toMatchObject({ id: 1, phone: '456', address: 'Otra dirección' });
  expect(f.businessInfo.create).toHaveBeenCalledTimes(1);
});

test.each(['post', 'patch'])('%s requiere ADMIN', async (method) => {
  await request(f.app)[method]('/api/admin/business').send(valid()).expect(401);
  await request(f.app)[method]('/api/admin/business').set('Authorization', 'Bearer invalid').send(valid()).expect(401);
  f.state.users[0].role = 'VIEWER';
  await write(method, valid()).expect(403);
  expect(f.businessInfo.find).not.toHaveBeenCalled();
});

test.each(['businessName', 'description', 'address', 'phone', 'email', 'openingHours'])('alta exige %s según B5', async (key) => {
  const data = valid(); delete data[key];
  await write('post', data).expect(400);
  expect(f.businessInfo.create).not.toHaveBeenCalled();
});
test.each([
  { email: 'incorrecto' }, { email: null }, { businessName: ' ' }, { address: null }, { phone: 123 },
  { openingHours: '' }, { instagram: 123 }, { whatsapp: 'x'.repeat(31) }, { description: 'x'.repeat(4001) },
  { id: 2 }, { createdAt: '2026-01-01' }, { updatedAt: '2026-01-01' }, { secret: 'unexpected' },
])('rechaza datos o campos reservados sin cambiar persistencia: %j', async (changes) => {
  await write('post', { ...valid(), ...changes }).expect(400);
  await write('post', valid()).expect(201);
  const before = structuredClone(f.vehicleState.businessInfo);
  await write('patch', changes).expect(400);
  expect(f.vehicleState.businessInfo).toEqual(before);
  expect(f.businessInfo.update).not.toHaveBeenCalled();
});

test('PATCH vacío y query strings desconocidos se rechazan; no hay aliases nuevos', async () => {
  await write('patch', {}).expect(400);
  await request(f.app).get('/api/business?unexpected=1').expect(400);
  await request(f.app).get('/api/business-info').expect(404);
  await request(f.app).put('/api/business-info').send(valid()).expect(404);
});

test('proyección explícita y fallo interno seguro', async () => {
  await write('post', valid()).expect(201);
  f.vehicleState.businessInfo.internalSecret = 'private';
  expect((await request(f.app).get('/api/business').expect(200)).body.data.internalSecret).toBeUndefined();
  f.businessInfo.find.mockRejectedValueOnce(new Error('password=private'));
  const result = await request(f.app).get('/api/business').expect(500);
  expect(result.body.error.code).toBe('INTERNAL_ERROR');
  expect(JSON.stringify(result.body)).not.toMatch(/private|password=|stack/);
});
