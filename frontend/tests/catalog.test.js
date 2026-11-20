import test from 'node:test';
import assert from 'node:assert/strict';
import { catalogParams, changeCatalog, catalogUrl, vehicleUrl, formatPrice } from '../src/lib/catalog.js';
import { createPublicApi } from '../src/api/public.js';
import { createApiClient } from '../src/api/client.js';

test('filtros, orden y página sobreviven al viaje catálogo → ficha → recarga → catálogo', () => {
  const query = 'q=Toyota&categoryId=16&condition=ZERO_KM&available=true&page=2&sortBy=price&sortOrder=desc';
  const detail = new URL(vehicleUrl(17, query), 'https://example.test');
  assert.equal(detail.pathname, '/vehiculos/17');
  assert.equal(catalogUrl(detail.search), catalogUrl(query));
  assert.equal(catalogParams(detail.search).get('page'), '2');
});
test('cambiar un filtro o el orden reinicia la página; paginar conserva filtros', () => {
  const query = catalogParams('q=Toyota&page=3&categoryId=16');
  for (const changes of [{ q: 'Polo' }, { categoryId: '17' }, { condition: 'USED' }, { available: 'false' }, { sortBy: 'price', sortOrder: 'desc' }]) {
    assert.equal(changeCatalog(query, changes).get('page'), '1');
  }
  const next = changeCatalog(query, { page: 4 });
  assert.equal(next.get('page'), '4'); assert.equal(next.get('q'), 'Toyota'); assert.equal(next.get('categoryId'), '16');
});
test('URL inválida se normaliza a parámetros públicos válidos y conserva false', () => {
  const params = catalogParams('active=false&token=secret&q=++&page=-1&categoryId=-2&available=false&condition=invalid&limit=500&sortBy=foo');
  assert.deepEqual(Object.fromEntries(params), { available: 'false', page: '1', limit: '9', sortBy: 'id', sortOrder: 'asc' });
  assert.equal(formatPrice('28000000.00'), '28.000.000,00');
});
test('E08, E13, E14 y E22 jamás adjuntan Bearer, aunque haya un token disponible al cliente', async () => {
  const calls = [];
  const client = createApiClient({ fetchImpl: async (url, options) => { calls.push({ url, options }); return Response.json({ data: [] }); } });
  const api = createPublicApi((path, options) => client(path, { ...options, token: 'synthetic-admin-token' }));
  await api.getBusiness(); await api.getCategories(); await api.getVehicles('page=1'); await api.getVehicle(17);
  assert.deepEqual(calls.map((call) => call.url), ['/api/business', '/api/categories', '/api/vehicles?page=1', '/api/vehicles/17']);
  for (const { options } of calls) { assert.equal(options.headers.Authorization, undefined); assert.equal(options.credentials, 'omit'); }
});
