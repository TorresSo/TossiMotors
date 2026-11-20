const validator = require('validator');

function readAuthConfig(env = process.env) {
  const errors = [];
  const secret = env.JWT_SECRET || '';
  if (Buffer.byteLength(secret, 'utf8') < 32) errors.push('JWT_SECRET (mínimo 32 bytes aleatorios)');
  const config = {
    jwt: { secret, issuer: env.JWT_ISSUER || 'tossi-motors-api', audience: env.JWT_AUDIENCE || 'tossi-motors-admin', expiresIn: 3600 },
    bcryptRounds: 12,
    resetLifetimeMs: 20 * 60 * 1000,
    smtp: null,
  };
  if (env.SMTP_HOST) {
    const port = Number(env.SMTP_PORT || 587);
    if (!Number.isInteger(port) || port < 1 || port > 65535) errors.push('SMTP_PORT');
    if (env.SMTP_SECURE && !['true', 'false'].includes(env.SMTP_SECURE)) errors.push('SMTP_SECURE');
    if (!validator.isEmail(env.SMTP_FROM || '')) errors.push('SMTP_FROM');
    if (Boolean(env.SMTP_USER) !== Boolean(env.SMTP_PASSWORD)) errors.push('SMTP_USER/SMTP_PASSWORD');
    config.smtp = { host: env.SMTP_HOST, port, secure: env.SMTP_SECURE === 'true', from: env.SMTP_FROM,
      ...(env.SMTP_USER ? { auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD } } : {}) };
  } else if (['SMTP_PORT', 'SMTP_FROM', 'SMTP_USER', 'SMTP_PASSWORD'].some((key) => env[key])) errors.push('SMTP_HOST');
  if (errors.length) {
    const error = new Error(`Configuración inválida: ${errors.join(', ')}`);
    error.code = 'INVALID_CONFIG';
    throw error;
  }
  return config;
}
module.exports = { readAuthConfig };
