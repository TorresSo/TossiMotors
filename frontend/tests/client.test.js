import test from 'node:test';
import assert from 'node:assert/strict';
import { createApiClient, ApiError } from '../src/api/client.js';

test('alta sólo confirma el 201 esperado; un 200 o 204 no anuncia éxito', async () => {
  for (const status of [200, 204]) {
    const request = createApiClient({ fetchImpl: async () => status === 204 ? new Response(null, { status }) : Response.json({ data: { id: 1 } }) });
    await assert.rejects(request('/queries', { access: 'public', method: 'POST', body: {}, expectedStatus: 201 }), { code: 'UNEXPECTED_STATUS' });
  }
  const request = createApiClient({ fetchImpl: async () => Response.json({ data: { id: 1, status: 'PENDING' } }, { status: 201 }) });
  assert.equal((await request('/queries', { access: 'public', method: 'POST', body: {}, expectedStatus: 201 })).data.id, 1);
});

test('lectura pública no envía Bearer aunque se proporcione un token; conserva data y meta', async () => {
  const payload = { data: [{ id: 1 }], meta: { page: 1, limit: 20, total: 1 } };
  const request = createApiClient({ baseUrl: '/api/', fetchImpl: async (url, options) => {
    assert.equal(url, '/api/business');
    assert.equal(options.headers.Authorization, undefined);
    assert.equal(options.credentials, 'omit');
    return Response.json(payload);
  } });
  assert.deepEqual(await request('/business', { access: 'public', token: 'test-only' }), payload);
});

test('operación privada lleva Bearer y acepta 204 sin intentar leer JSON', async () => {
  const request = createApiClient({ fetchImpl: async (url, options) => {
    assert.equal(options.headers.Authorization, 'Bearer test-only');
    assert.equal(options.method, 'DELETE');
    return new Response(null, { status: 204 });
  } });
  assert.deepEqual(await request('/resource/1', { access: 'bearer', token: 'test-only', method: 'DELETE' }), { data: null });
});

test('conserva el error del contrato y los errores por campo', async () => {
  const error = { code: 'VALIDATION_ERROR', message: 'Revisá los campos.', details: [{ field: 'name', message: 'Requerido' }], requestId: 'test-request' };
  const request = createApiClient({ fetchImpl: async () => Response.json({ error }, { status: 400 }) });
  await assert.rejects(request('/business', { access: 'public' }), (actual) => {
    assert.ok(actual instanceof ApiError);
    assert.equal(actual.status, 400);
    for (const key of Object.keys(error)) assert.deepEqual(actual[key], error[key]);
    return true;
  });
});

test('exige declarar el acceso y no hace una llamada privada sin token', async () => {
  const request = createApiClient({ fetchImpl: () => assert.fail('No debe llamar a la red') });
  await assert.rejects(request('/business'), TypeError);
  await assert.rejects(request('/users/me', { access: 'bearer' }), { code: 'UNAUTHENTICATED' });
});

test('traduce fallo de red y respuesta no JSON; conserva cancelación', async () => {
  await assert.rejects(createApiClient({ fetchImpl: async () => { throw new TypeError('fetch failed'); } })('/business', { access: 'public' }), { code: 'NETWORK_ERROR' });
  await assert.rejects(createApiClient({ fetchImpl: async () => new Response('<html>error</html>', { status: 502 }) })('/business', { access: 'public' }), { code: 'INVALID_RESPONSE', status: 502 });
  await assert.rejects(createApiClient({ fetchImpl: async () => { throw new DOMException('Aborted', 'AbortError'); } })('/business', { access: 'public' }), { name: 'AbortError' });
});
