const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const request = require('supertest');
const fixture = require('./helpers/category-fixture');
const collection = require('../postman/TossiMotors.postman_collection.json');
const environment = require('../postman/TossiMotors.local.postman_environment.json');
const requests = collection.item.flatMap((folder) => folder.item);

// Ejecuta los scripts y requests reales de la colección contra Express/services.
// El adaptador pm es acotado: no acredita ejecución del sandbox de Postman ni SQL.
function pmExpect(actual) {
  const result = {
    eql: (expected) => assert.deepEqual(actual, expected),
    have: { property: (key) => assert.ok(Object.hasOwn(actual, key), `Falta ${key}`) },
    not: {
      match: (pattern) => assert.doesNotMatch(actual, pattern),
      have: { property: (key) => assert.ok(!Object.hasOwn(actual, key), `No debe existir ${key}`) },
    },
  };
  return { to: result };
}

test('colección cubre exactamente todas las rutas implementadas; environment sin secretos', () => {
  const implemented = fs.readdirSync(path.join(__dirname, '../src/routes')).filter((name) => name.endsWith('-routes.js'))
    .flatMap((name) => [...fs.readFileSync(path.join(__dirname, '../src/routes', name), 'utf8').matchAll(/router\.(get|post|patch|delete)\('([^']+)'/g)]
      .map((match) => `${match[1].toUpperCase()} ${match[2]}`));
  const listed = [...new Set(requests.map(({ request: r }) => `${r.method} ${r.url.replace('{{baseUrl}}', '').split('?')[0].replace(/\{\{[^}]+Id\}\}/g, ':id')}`))];
  expect(listed.sort()).toEqual(implemented.sort());
  expect(implemented).toHaveLength(31);
  const documented = [...fs.readFileSync(path.join(__dirname, '../docs/api-endpoints.md'), 'utf8')
    .matchAll(/\| (?:H01|E\d{2}) \| (GET|POST|PATCH|DELETE) \| `\/api([^`]+)`/g)]
    .map((match) => `${match[1]} ${match[2]}`);
  expect(documented.sort()).toEqual(implemented.sort());
  const variableNames = new Set(environment.values.map(({ key }) => key));
  for (const match of JSON.stringify(collection).matchAll(/\{\{([^}]+)\}\}/g)) {
    expect(match[1] === '$guid' || variableNames.has(match[1])).toBe(true);
  }
  for (const { key, value } of environment.values) if (/password|token/i.test(key) && !key.startsWith('run')) expect(value).toBe('');
  for (const item of requests) {
    expect(item.request.url).toMatch(/^\{\{baseUrl\}\}/);
    expect(item.event.some((event) => event.listen === 'test')).toBe(true);
    for (const event of item.event) expect(() => new vm.Script(event.script.exec.join('\n'))).not.toThrow();
    expect(item.response).toHaveLength(1);
    const example = item.response[0];
    expect(example.originalRequest.method).toBe(item.request.method);
    expect(example.originalRequest.url).toEqual(item.request.url);
    const expectedStatus = Number(item.event.find((event) => event.listen === 'test').script.exec.join('\n').match(/status\((\d+)\)/)[1]);
    expect(example.code).toBe(expectedStatus);
    if (example.code === 204) expect(example.body).toBe('');
    else {
      const body = JSON.parse(example.body);
      expect(body).toHaveProperty(example.code >= 400 ? 'error' : 'data');
      expect(example.body).not.toMatch(/passwordHash|tokenHash|"password"\s*:/);
    }
  }
});

test.each([false, true])('recorrido secuencial de Postman con estado inicial vacío=%s', async (empty) => {
  const f = await fixture();
  const vars = new Map(environment.values.map(({ key, value }) => [key, value]));
  vars.set('adminEmail', 'ana@example.test'); vars.set('adminPassword', 'ContraseñaSegura123!');
  if (empty) {
    f.state.users = [];
    vars.set('runInitialRegistration', 'true'); vars.set('runBusinessCreate', 'true');
  } else {
    await f.services.businessInfoService.create({ businessName: 'Tossi', description: 'Demo', address: 'Demo 123', phone: '123', email: 'demo@example.test', openingHours: '9 a 18' });
  }
  const originalCategories = structuredClone(f.vehicleState.categories);
  const skip = Symbol('skip');
  let executed = 0, skipped = 0, stopped = false;
  const replace = (text) => text.replace(/\{\{([^}]+)\}\}/g, (_, key) => {
    if (key === '$guid') return randomUUID();
    assert.ok(vars.has(key), `Variable sin resolver: ${key}`); return String(vars.get(key));
  });
  for (const item of requests) {
    const pm = {
      environment: { get: (key) => vars.get(key), set: (key, value) => vars.set(key, value), unset: (key) => vars.delete(key) },
      variables: { replaceIn: replace }, expect: pmExpect,
      test: (label, fn) => { try { fn(); } catch (error) { throw new Error(`${item.name}: ${label}: ${error.message}`); } },
      execution: { skipRequest: () => { throw skip; }, setNextRequest: () => { stopped = true; } },
    };
    try {
      for (const event of item.event.filter((event) => event.listen === 'prerequest')) vm.runInNewContext(event.script.exec.join('\n'), { pm }, { timeout: 1000 });
    } catch (error) { if (error !== skip) throw error; skipped++; continue; }
    const url = new URL(replace(item.request.url));
    let http = request(f.app)[item.request.method.toLowerCase()](url.pathname + url.search);
    if (item.request.auth.type === 'bearer') http = http.set('Authorization', `Bearer ${replace(item.request.auth.bearer[0].value)}`);
    if (item.request.body) http = http.send(JSON.parse(replace(item.request.body.raw)));
    const response = await http;
    pm.response = { code: response.status, json: () => response.body, text: () => response.text,
      to: { have: { status: (expected) => assert.equal(response.status, expected) } } };
    for (const event of item.event.filter((event) => event.listen === 'test')) vm.runInNewContext(event.script.exec.join('\n'), { pm }, { timeout: 1000 });
    expect(stopped).toBe(false);
    executed++;
  }
  expect(executed).toBe(empty ? 49 : 47);
  expect(skipped).toBe(empty ? 3 : 5);
  expect(f.vehicleState.categories).toEqual(originalCategories);
  expect(f.vehicleState.vehicles).toEqual([]);
  expect(f.vehicleState.images).toEqual([]);
  expect(f.vehicleState.queries).toEqual([]);
  expect(f.state.emails).toEqual([]);
});
