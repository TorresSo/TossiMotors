const request = require('supertest');
const express = require('express');
const app = require('../src/app');
const errorHandler = require('../src/middlewares/error-handler');
const { ConnectionError, ValidationError, UniqueConstraintError } = require('sequelize');

test('health carga sin configuración ni conexión y responde JSON', async () => {
  const response = await request(app).get('/api/health').expect(200);
  expect(response.body).toEqual({ data: { status: 'ok', service: 'tossi-motors-api' } });
  expect(response.headers['x-request-id']).toMatch(/^[a-f0-9-]{36}$/);
  expect(response.headers['x-powered-by']).toBeUndefined();
});

test.each(['/no-existe', '/api/ruta-inexistente', '/api/auth/login'])('404 uniforme: %s', async (url) => {
  const response = await request(app).get(url).expect(404);
  expect(response.body.error).toEqual({ code: 'NOT_FOUND', message: 'Ruta no encontrada.', requestId: response.headers['x-request-id'] });
});

test('método sin implementar devuelve 404', async () => {
  await request(app).post('/api/health').send({}).expect(404);
});

test('health rechaza parámetros y datos fuera de contrato', async () => {
  await request(app).get('/api/health?debug=true').expect(422);
  await request(app).get('/api/health').send({ sql: true }).expect(422);
});

test('parámetro de ruta con codificación inválida produce 400, no un error interno', async () => {
  const response = await request(app).get('/api/vehicles/%E0%A4%A').expect(400);
  expect(response.body.error.code).toBe('INVALID_URL');
  expect(JSON.stringify(response.body)).not.toMatch(/decode|stack|URIError/);
});

test('Helmet activo, sin CORS permisivo ni confianza en proxies', async () => {
  const response = await request(app).get('/api/health').set('Origin', 'https://untrusted.example').expect(200);
  expect(response.headers['x-content-type-options']).toBe('nosniff');
  expect(response.headers['x-frame-options']).toBe('SAMEORIGIN');
  expect(response.headers['content-security-policy']).toBeDefined();
  expect(response.headers['access-control-allow-origin']).toBeUndefined();
  expect(app.get('trust proxy')).toBe(false);
});

test.each([
  ['{ "password":', 'application/json', 400, 'INVALID_JSON'],
  ['a'.repeat(66000), 'application/json', 413, 'PAYLOAD_TOO_LARGE'],
  ['password=secret', 'text/plain', 415, 'UNSUPPORTED_MEDIA_TYPE'],
])('errores de entrada seguros, caso %#', async (body, contentType, status, code) => {
  const response = await request(app).post('/api/health').set('Content-Type', contentType).send(body).expect(status);
  expect(response.body.error.code).toBe(code);
  expect(JSON.stringify(response.body)).not.toMatch(/password|secret|stack/);
});

test.each([
  [new Error('secret SQL password'), 500, 'INTERNAL_ERROR'],
  [new ConnectionError(new Error('secret SQL password')), 503, 'DEPENDENCY_UNAVAILABLE'],
  [new ValidationError('secret SQL password'), 422, 'VALIDATION_ERROR'],
  [new UniqueConstraintError({ message: 'secret SQL password' }), 409, 'CONFLICT'],
])('errores internos no filtran detalles (%s)', async (error, status, code) => {
  const fixture = express();
  fixture.use((req, res, next) => { req.requestId = 'test-request'; next(error); });
  fixture.use(errorHandler);
  const response = await request(fixture).get('/').expect(status);
  expect(response.body.error.code).toBe(code);
  expect(response.body.error.requestId).toBe('test-request');
  expect(JSON.stringify(response.body)).not.toMatch(/secret|SQL|password|stack/);
});
