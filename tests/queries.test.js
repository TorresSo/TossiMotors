const request = require('supertest');
const fixture = require('./helpers/contact-fixture');
const valid = () => ({ name: ' Ana ', email: ' ANA@example.test ', subject: ' Información ', message: ' Quisiera más información. ' });
let f;
beforeEach(async () => { f = await fixture(); });
const create = (data = valid()) => request(f.app).post('/api/queries').send(data);
const admin = (method, path = '', body) => request(f.app)[method](`/api/queries${path}`).set('Authorization', f.authorization).send(body);
const vehicle = () => f.services.vehicleService.create({ categoryId: 1, brand: 'Toyota', model: 'Etios', year: 2025, condition: 'USED', price: '100.00', description: 'Demo', fuelType: 'Nafta', transmission: 'Manual', images: [{ imageUrl: 'https://example.test/a.jpg' }] });

test.each([undefined, null, '+54 11 1234'])('alta pública sin token, PENDING y teléfono %s', async (phone) => {
  const result = await create({ ...valid(), ...(phone === undefined ? {} : { phone }) }).expect(201);
  expect(Object.keys(result.body.data).sort()).toEqual(['createdAt', 'id', 'status']);
  expect(result.body.data.status).toBe('PENDING');
  expect(f.vehicleState.queries[0]).toMatchObject({ name: 'Ana', email: 'ana@example.test', phone: phone ?? null, vehicleId: null, subject: 'Información', message: 'Quisiera más información.' });
  expect(result.headers['cache-control']).toBe('no-store');
  expect(f.emailSender.sendPasswordReset).not.toHaveBeenCalled();
});

test('vínculo visible, disponible=false permitido; vehículo inexistente/oculto rechazado', async () => {
  const v = await vehicle();
  await f.services.vehicleService.update(v.id, { available: false });
  const row = (await create({ ...valid(), vehicleId: v.id }).expect(201)).body.data;
  const detail = (await admin('get', `/${row.id}`).expect(200)).body.data;
  expect(detail).toMatchObject({ vehicleId: v.id, vehicle: { id: v.id, brand: 'Toyota' } });
  expect(Object.keys(detail.vehicle).sort()).toEqual(['brand', 'id', 'model', 'version']);
  await create({ ...valid(), vehicleId: 999 }).expect(400);
  f.vehicleState.vehicles[0].active = false;
  await create({ ...valid(), vehicleId: v.id }).expect(400);
  f.vehicleState.vehicles[0].active = true;
  f.vehicleState.categories[0].active = false;
  await create({ ...valid(), vehicleId: v.id }).expect(400);
  expect(f.vehicleState.queries).toHaveLength(1);
});

test.each(['name', 'email', 'subject', 'message'])('obligatorio %s', async (key) => {
  const data = valid(); delete data[key];
  await create(data).expect(400);
  expect(f.queries.create).not.toHaveBeenCalled();
});

test('errores por campo no exponen los valores enviados', async () => {
  const result = await create({ ...valid(), email: 'sensitive-invalid-address', message: '' }).expect(400);
  expect(result.body.error.details).toEqual([
    { field: 'email', message: 'Ingresá un email válido de hasta 254 caracteres.' },
    { field: 'message', message: 'Ingresá un mensaje de hasta 4000 caracteres.' },
  ]);
  expect(JSON.stringify(result.body)).not.toContain('sensitive-invalid-address');
  expect(f.queries.create).not.toHaveBeenCalled();
});

test('vehículo oculto identifica vehicleId sin exponer datos internos', async () => {
  const result = await create({ ...valid(), vehicleId: 999 }).expect(400);
  expect(result.body.error.details[0].field).toBe('vehicleId');
  expect(Object.keys(result.body.error.details[0]).sort()).toEqual(['field', 'message']);
});
test.each([
  { email: 'invalid' }, { name: ' ' }, { name: 'a'.repeat(161) }, { message: 'a'.repeat(4001) },
  { subject: null }, { phone: 123 }, { phone: 'a'.repeat(31) }, { vehicleId: '1' }, { vehicleId: 0 },
  { vehicleId: 2147483648 }, { vehicleId: 1.5 }, { status: 'PENDING' }, { status: 'ANSWERED' },
  { id: 1 }, { createdAt: '2026-01-01' }, { updatedAt: '2026-01-01' }, { unexpected: true },
])('entrada rechazada antes del service: %j', async (change) => {
  await create({ ...valid(), ...change }).expect(400);
  expect(f.unitOfWork.run).not.toHaveBeenCalled();
  expect(f.vehicleState.queries).toEqual([]);
});

test.each([['get', ''], ['get', '/999'], ['patch', '/999/status'], ['delete', '/999']])('%s %s exige ADMIN antes de acceder a datos', async (method, path) => {
  await request(f.app)[method](`/api/queries${path}`).send({}).expect(401);
  await request(f.app)[method](`/api/queries${path}`).set('Authorization', 'Bearer invalid').send({}).expect(401);
  f.state.users[0].role = 'VIEWER';
  await admin(method, path, {}).expect(403);
  expect(f.queries.findById).not.toHaveBeenCalled();
  expect(f.queries.list).not.toHaveBeenCalled();
});

test('listado, paginación, orden estable y GET no modifica estado ni fechas', async () => {
  for (let i = 0; i < 3; i++) await create().expect(201);
  f.vehicleState.queries.forEach((q) => { q.createdAt = new Date('2026-01-01'); });
  const before = structuredClone(f.vehicleState.queries);
  const result = await admin('get', '?page=2&limit=1').expect(200);
  expect(result.body.meta).toEqual({ page: 2, limit: 1, total: 3 });
  expect(result.body.data.map((q) => q.id)).toEqual([2]);
  expect((await admin('get', '?sortBy=id&sortOrder=asc').expect(200)).body.data.map((q) => q.id)).toEqual([1, 2, 3]);
  expect((await admin('get', '?page=100').expect(200)).body.data).toEqual([]);
  await admin('get', '/1').expect(200);
  expect(f.vehicleState.queries).toEqual(before);
});

test('PENDING -> READ -> ANSWERED y regreso; filtrar los tres estados', async () => {
  const row = (await create().expect(201)).body.data;
  for (const status of ['PENDING', 'READ', 'ANSWERED', 'PENDING']) {
    await admin('patch', `/${row.id}/status`, { status }).expect(200);
    const result = await admin('get', `?status=${status}`).expect(200);
    expect(result.body.data[0]).toMatchObject({ id: row.id, status });
    expect(result.body.meta.total).toBe(1);
    const other = status === 'PENDING' ? 'READ' : 'PENDING';
    expect((await admin('get', `?status=${other}`).expect(200)).body.data).toEqual([]);
  }
  for (const status of ['read', 'INVALID', null, 1]) await admin('patch', `/${row.id}/status`, { status }).expect(400);
  await admin('patch', `/${row.id}/status`, {}).expect(400);
  await admin('patch', `/${row.id}/status`, { status: 'READ', message: 'No' }).expect(400);
  expect(f.vehicleState.queries[0].status).toBe('PENDING');
});

test.each(['status=invalid', 'status=READ&status=PENDING', 'page=0', 'page=1.5', 'limit=101', 'limit=1&limit=2', 'page=2147483647&limit=100', 'sortBy=message', 'sortBy=id;DROP', 'sortOrder=up', 'unknown=x'])('filtro/orden inválido %s', async (query) => {
  await admin('get', `?${query}`).expect(400);
  expect(f.queries.list).not.toHaveBeenCalled();
});

test('404 en detalle/cambio/borrado; ID inválido; eliminación 204', async () => {
  await admin('get', '/999').expect(404);
  await admin('patch', '/999/status', { status: 'READ' }).expect(404);
  await admin('delete', '/999').expect(404);
  await admin('get', '/0').expect(400);
  const row = (await create().expect(201)).body.data;
  await admin('delete', `/${row.id}`, { id: row.id }).expect(400);
  const deleted = await admin('delete', `/${row.id}`).expect(204);
  expect(deleted.text).toBe('');
  await admin('get', `/${row.id}`).expect(404);
  expect((await admin('get').expect(200)).body.meta.total).toBe(0);
});

test('borrado del vehículo conserva todos los datos de la consulta (fixture, no FK real)', async () => {
  const v = await vehicle();
  const q = (await create({ ...valid(), vehicleId: v.id }).expect(201)).body.data;
  await admin('patch', `/${q.id}/status`, { status: 'ANSWERED' }).expect(200);
  const before = (await admin('get', `/${q.id}`).expect(200)).body.data;
  await request(f.app).delete(`/api/vehicles/${v.id}`).set('Authorization', f.authorization).expect(204);
  const after = (await admin('get', `/${q.id}`).expect(200)).body.data;
  expect(after).toEqual({ ...before, vehicleId: null, vehicle: null });
});

test('service asigna PENDING y valida estados; errores no filtran información interna', async () => {
  expect((await f.services.queryService.create({ ...valid(), status: 'ANSWERED' })).status).toBe('PENDING');
  expect(() => f.services.queryService.updateStatus(1, 'invalid')).toThrow('Estado de consulta inválido');
  f.queries.list.mockRejectedValueOnce(new Error('SQL password=private-server'));
  const result = await admin('get').expect(500);
  expect(result.body.error.code).toBe('INTERNAL_ERROR');
  expect(JSON.stringify(result.body)).not.toMatch(/private-server|password=|stack/);
  expect(result.body.error.requestId).toBe(result.headers['x-request-id']);
});
