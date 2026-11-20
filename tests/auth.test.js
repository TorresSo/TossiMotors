const request = require('supertest');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { createHash } = require('node:crypto');
const { ConnectionError } = require('sequelize');
const fixture = require('./helpers/auth-fixture');
const administrator = { name: 'Ana', surname: 'Pérez', email: 'ana@example.com', phone: '+54 11 5555-0101', password: 'ContraseñaSegura123!' };
let f;
beforeEach(() => { f = fixture(); });
const register = (data = administrator) => request(f.app).post('/api/auth/register').send(data);
const login = (data = administrator) => request(f.app).post('/api/auth/login').send({ email: data.email, password: data.password });
async function session() { await register().expect(201); return (await login().expect(200)).body.data.accessToken; }
const me = (token) => request(f.app).get('/api/users/me').set('Authorization', `Bearer ${token}`);
const forgot = (email = administrator.email) => request(f.app).post('/api/auth/forgot-password').send({ email });
const reset = (token, newPassword = 'OtraContraseñaSegura123!') => request(f.app).post('/api/auth/reset-password').send({ token, newPassword });

test('registro normaliza email y datos, asigna ADMIN y persiste sólo bcrypt', async () => {
  const response = await register({ ...administrator, email: ' ANA@EXAMPLE.COM ', name: ' Ana ' }).expect(201);
  expect(response.body.data).toMatchObject({ name: 'Ana', email: administrator.email, role: 'ADMIN', active: true });
  expect(response.body.data).not.toHaveProperty('passwordHash');
  expect(response.body.data).not.toHaveProperty('tokenVersion');
  expect(await bcrypt.compare(administrator.password, f.state.users[0].passwordHash)).toBe(true);
  expect(response.headers['cache-control']).toBe('no-store');
});
test('segundo registro público queda cerrado aunque email sea diferente', async () => {
  await register().expect(201);
  await register({ ...administrator, email: 'otro@example.com' }).expect(409);
  expect(f.state.users).toHaveLength(1);
});
test('registros iniciales concurrentes: exactamente un éxito', async () => {
  const results = await Promise.all([register(), register({ ...administrator, email: 'otro@example.com' })]);
  expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
  expect(f.state.users).toHaveLength(1);
});
test('ADMIN crea otro administrador; rechaza email duplicado normalizado', async () => {
  const token = await session();
  await request(f.app).post('/api/admin/users').send(administrator).expect(401);
  await request(f.app).post('/api/admin/users').set('Authorization', `Bearer ${token}`).send({ ...administrator, email: ' ANA@EXAMPLE.COM ' }).expect(409);
  const response = await request(f.app).post('/api/admin/users').set('Authorization', `Bearer ${token}`).send({ ...administrator, email: 'otra@example.com' }).expect(201);
  expect(response.body.data.role).toBe('ADMIN');
  expect(f.state.users).toHaveLength(2);
});
test.each([
  {}, { ...administrator, name: '' }, { ...administrator, surname: null }, { ...administrator, email: 'no-email' },
  { ...administrator, phone: {} }, { ...administrator, phone: 'sin números' }, { ...administrator, password: 'corta' },
  { ...administrator, password: 'é'.repeat(37) }, { ...administrator, role: 'ADMIN' },
  { ...administrator, active: false }, { ...administrator, tokenVersion: 99 }, { ...administrator, password: ' '.repeat(12) }, [],
])('registro inválido, caso %#, no escribe', async (data) => {
  await register(data).expect(422);
  expect(f.state.users).toHaveLength(0);
});
test('login devuelve JWT de una hora y datos seguros sin modificar usuario', async () => {
  await register().expect(201);
  const before = structuredClone(f.state.users);
  const response = await login({ ...administrator, email: ' ANA@EXAMPLE.COM ' }).expect(200);
  const { accessToken, expiresIn, user } = response.body.data;
  expect(expiresIn).toBe(3600);
  expect(f.tokens.verify(accessToken).id).toBe(user.id);
  expect(jwt.decode(accessToken).exp - jwt.decode(accessToken).iat).toBe(3600);
  expect(JSON.stringify(response.body)).not.toMatch(/passwordHash|tokenVersion/);
  expect(f.state.users).toEqual(before);
});
test('contraseña incorrecta y cuenta inexistente responden igual', async () => {
  await register().expect(201);
  const wrong = await login({ ...administrator, password: 'ContraseñaIncorrecta' }).expect(401);
  const missing = await login({ ...administrator, email: 'nadie@example.com' }).expect(401);
  expect(wrong.body.error.code).toBe(missing.body.error.code);
  expect(wrong.body.error.message).toBe(missing.body.error.message);
});
test('acceso sin token, token inválido y token vencido', async () => {
  await register().expect(201);
  await request(f.app).get('/api/users/me').expect(401);
  await me('invalido').expect(401);
  const expired = jwt.sign({ tokenVersion: 0 }, f.jwtConfig.secret, { subject: '1', issuer: f.jwtConfig.issuer, audience: f.jwtConfig.audience, expiresIn: -1 });
  await me(expired).expect(401);
});
test.each([
  { algorithm: 'HS384' }, { issuer: 'otro' }, { audience: 'otro' }, { subject: '0' },
])('rechaza JWT con parámetros no admitidos, caso %#', async (extra) => {
  await register().expect(201);
  const token = jwt.sign({ tokenVersion: 0 }, f.jwtConfig.secret, { algorithm: 'HS256', issuer: f.jwtConfig.issuer, audience: f.jwtConfig.audience, subject: '1', expiresIn: 3600, ...extra });
  await me(token).expect(401);
});
test('acceso autorizado usa identidad del token y estado actual', async () => {
  const token = await session();
  const response = await me(token).expect(200);
  expect(response.body.data.email).toBe(administrator.email);
  f.state.users[0].active = false;
  await me(token).expect(401);
});
test('authorize devuelve 403 ante identidad válida sin rol ADMIN', async () => {
  const token = await session();
  // Identidad controlada: no se agrega CLIENTE al esquema SQL.
  f.state.users[0].role = 'CLIENTE';
  await me(token).expect(403);
});
test('fallo SQL durante autenticación devuelve 503 sin filtrar detalles', async () => {
  const token = await session();
  f.users.findById = async () => { throw new ConnectionError(new Error('SQL password privado')); };
  const response = await me(token).expect(503);
  expect(JSON.stringify(response.body)).not.toMatch(/password|privado|SQL/);
});
test('perfil actualiza parcialmente sin cambiar privilegios ni revocar al cambiar nombre', async () => {
  const token = await session();
  const response = await request(f.app).patch('/api/users/me').set('Authorization', `Bearer ${token}`).send({ name: ' Alicia ', phone: '1234567' }).expect(200);
  expect(response.body.data).toMatchObject({ name: 'Alicia', surname: 'Pérez', reauthenticationRequired: false });
  await me(token).expect(200);
});
test.each([{}, { role: 'ADMIN' }, { passwordHash: 'x' }, { password: 'OtroPassword123!' }, { name: null }, { currentPassword: 'x' }])('rechaza PATCH inválido, caso %#', async (data) => {
  const token = await session();
  const before = structuredClone(f.state.users);
  await request(f.app).patch('/api/users/me').set('Authorization', `Bearer ${token}`).send(data).expect(422);
  expect(f.state.users).toEqual(before);
});
test('cambio de email exige contraseña actual y revoca JWT y recuperación pendiente', async () => {
  const token = await session();
  await forgot().expect(202);
  const change = (body) => request(f.app).patch('/api/users/me').set('Authorization', `Bearer ${token}`).send(body);
  await change({ email: 'nueva@example.com' }).expect(422);
  await change({ email: 'nueva@example.com', currentPassword: 'Incorrecta123!' }).expect(401);
  const response = await change({ email: ' NUEVA@example.com ', currentPassword: administrator.password }).expect(200);
  expect(response.body.data.reauthenticationRequired).toBe(true);
  await me(token).expect(401);
  await reset(f.state.emails[0].token).expect(400);
  await login({ ...administrator, email: 'nueva@example.com' }).expect(200);
});
test('perfil rechaza email de otro administrador sin modificar la cuenta', async () => {
  const token = await session();
  await request(f.app).post('/api/admin/users').set('Authorization', `Bearer ${token}`).send({ ...administrator, email: 'otra@example.com' }).expect(201);
  await request(f.app).patch('/api/users/me').set('Authorization', `Bearer ${token}`).send({ email: 'otra@example.com', currentPassword: administrator.password }).expect(409);
  expect(f.state.users[0].email).toBe(administrator.email);
  await me(token).expect(200);
});
test('logout revoca TODOS los JWT anteriores; el siguiente login funciona', async () => {
  const first = await session();
  const second = (await login()).body.data.accessToken;
  const response = await request(f.app).post('/api/auth/logout').set('Authorization', `Bearer ${first}`).expect(204);
  expect(response.text).toBe('');
  await me(first).expect(401);
  await me(second).expect(401);
  const fresh = (await login().expect(200)).body.data.accessToken;
  await me(fresh).expect(200);
  expect(f.state.users[0].tokenVersion).toBe(1);
});
test('recuperación tiene respuesta genérica, almacena hash y permite un solo uso', async () => {
  const accessToken = await session();
  const known = await forgot().expect(202);
  const unknown = await forgot('nadie@example.com').expect(202);
  expect(known.body).toEqual(unknown.body);
  expect(f.state.emails).toHaveLength(1);
  const raw = f.state.emails[0].token;
  expect(raw).toMatch(/^[a-f0-9]{64}$/);
  expect(f.state.resets[0].tokenHash).toBe(createHash('sha256').update(raw).digest('hex'));
  expect(JSON.stringify(known.body)).not.toContain(raw);
  expect(f.state.resets[0].expiresAt - f.state.resets[0].createdAt).toBe(20 * 60 * 1000);
  await reset(raw).expect(200);
  await reset(raw).expect(400);
  await me(accessToken).expect(401);
  await login().expect(401);
  await login({ ...administrator, password: 'OtraContraseñaSegura123!' }).expect(200);
  expect(f.state.resets[0].usedAt).toBeTruthy();
});
test('dos restablecimientos simultáneos producen exactamente un éxito', async () => {
  await register().expect(201); await forgot().expect(202);
  const raw = f.state.emails[0].token;
  const results = await Promise.all([reset(raw), reset(raw)]);
  expect(results.map((r) => r.status).sort()).toEqual([200, 400]);
  expect(f.state.users[0].tokenVersion).toBe(1);
});
test('nueva recuperación revoca la anterior; token vencido e inventado se rechazan', async () => {
  await register().expect(201); await forgot().expect(202); await forgot().expect(202);
  await reset(f.state.emails[0].token).expect(400);
  f.advance(20 * 60 * 1000);
  await reset(f.state.emails[1].token).expect(400);
  await reset('a'.repeat(64)).expect(400);
  expect(f.state.users[0].tokenVersion).toBe(0);
});
test('fallo de correo mantiene respuesta genérica y revoca el token', async () => {
  await register().expect(201);
  f.emailSender.sendPasswordReset.mockRejectedValue(new Error('SMTP credencial privada'));
  const response = await forgot().expect(202);
  expect(response.body).toEqual((await forgot('nadie@example.com')).body);
  expect(f.state.resets[0].revokedAt).toBeTruthy();
});
test('fallo al cambiar contraseña hace rollback también del consumo', async () => {
  await register().expect(201); await forgot().expect(202);
  const before = structuredClone(f.state.users);
  f.users.update = async () => { throw new Error('fallo simulado'); };
  await reset(f.state.emails[0].token).expect(500);
  expect(f.state.users).toEqual(before);
  expect(f.state.resets[0].usedAt).toBeNull();
});
test('rate limit del login produce 429 uniforme', async () => {
  for (let i = 0; i < 10; i++) await login().expect(401);
  const response = await login().expect(429);
  expect(response.body.error.code).toBe('RATE_LIMITED');
  expect(response.headers['retry-after']).toBeDefined();
});
test('rechaza query inesperada, tipo no JSON y reset inválido antes de consultar', async () => {
  await request(f.app).post('/api/auth/login?admin=true').send({ email: administrator.email, password: administrator.password }).expect(422);
  await request(f.app).post('/api/auth/register').type('form').send(administrator).expect(415);
  await reset('malformado').expect(422);
  await forgot('invalido').expect(422);
  expect(f.state.resets).toHaveLength(0);
});
