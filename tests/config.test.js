const { readConfig } = require('../src/config/env');
const { getConnection, closeConnection } = require('../src/database/connection');
const valid = { DB_HOST: 'localhost', DB_NAME: 'test', DB_USER: 'test', DB_PASSWORD: 'dummy-only-test' };

test('valida configuración y valores TLS seguros predeterminados', () => {
  const config = readConfig(valid);
  expect(config.port).toBe(3000);
  expect(config.database).toMatchObject({ port: 1433, encrypt: true, trustServerCertificate: false });
});
test.each(['DB_HOST', 'DB_NAME', 'DB_USER', 'DB_PASSWORD'])('rechaza falta de %s sin imprimir valores', (key) => {
  expect(() => readConfig({ ...valid, [key]: '' })).toThrow(key);
  expect(() => readConfig({ ...valid, [key]: '' })).not.toThrow('dummy-only-test');
});
test.each([
  { PORT: '3000junk' }, { PORT: '0' }, { DB_PORT: '65536' }, { DB_PORT: '-1' },
  { DB_ENCRYPT: 'yes' }, { DB_INSTANCE: 'SQLEXPRESS', DB_PORT: '1433' },
  { NODE_ENV: 'production', DB_ENCRYPT: 'false' },
  { NODE_ENV: 'production', DB_TRUST_SERVER_CERTIFICATE: 'true' },
])('rechaza configuración inválida %j', (extra) => expect(() => readConfig({ ...valid, ...extra })).toThrow());
test('instancia nombrada sin puerto', () => {
  expect(readConfig({ ...valid, DB_INSTANCE: 'SQLEXPRESS', DB_PORT: '' }).database).toMatchObject({ instance: 'SQLEXPRESS', port: undefined });
});
test('conexión singleton, dialecto mssql, sin abrir sockets', async () => {
  const previous = { ...process.env };
  Object.assign(process.env, valid, { NODE_ENV: 'test', DB_INSTANCE: '', DB_PORT: '1433' });
  try {
    const first = getConnection();
    expect(getConnection()).toBe(first);
    expect(first.getDialect()).toBe('mssql');
    expect(first.options.logging).toBe(false);
  } finally {
    await closeConnection();
    process.env = previous;
  }
});
