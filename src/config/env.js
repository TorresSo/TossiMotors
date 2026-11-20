const path = require('node:path');
const dotenv = require('dotenv');

function loadEnv() {
  dotenv.config({ path: path.resolve(__dirname, '../../.env'), quiet: true });
}

function readConfig(env = process.env) {
  const errors = [];
  const required = (key) => {
    const value = env[key];
    if (typeof value !== 'string' || !value.trim()) errors.push(key);
    return value;
  };
  const integer = (key, fallback) => {
    const value = env[key] || String(fallback);
    if (!/^\d+$/.test(value) || Number(value) < 1 || Number(value) > 65535) errors.push(key);
    return Number(value);
  };
  const boolean = (key, fallback) => {
    if (env[key] === undefined || env[key] === '') return fallback;
    if (!['true', 'false'].includes(env[key])) errors.push(key);
    return env[key] === 'true';
  };
  const nodeEnv = env.NODE_ENV || 'development';
  if (!['development', 'test', 'production'].includes(nodeEnv)) errors.push('NODE_ENV');
  const instance = env.DB_INSTANCE?.trim() || undefined;
  if (instance && env.DB_PORT) errors.push('DB_PORT/DB_INSTANCE');
  const config = {
    nodeEnv,
    host: env.HOST || '127.0.0.1',
    port: integer('PORT', 3000),
    database: {
      host: required('DB_HOST'),
      name: required('DB_NAME'),
      username: required('DB_USER'),
      password: required('DB_PASSWORD'),
      port: instance ? undefined : integer('DB_PORT', 1433),
      instance,
      encrypt: boolean('DB_ENCRYPT', true),
      trustServerCertificate: boolean('DB_TRUST_SERVER_CERTIFICATE', false),
    },
  };
  if (nodeEnv === 'production' && (!config.database.encrypt || config.database.trustServerCertificate)) {
    errors.push('DB_TLS');
  }
  if (errors.length) {
    const error = new Error(`Configuración inválida: ${[...new Set(errors)].join(', ')}`);
    error.code = 'INVALID_CONFIG';
    throw error;
  }
  return config;
}

module.exports = { loadEnv, readConfig };
