const AppError = require('../errors/app-error');
module.exports = async function authenticate(req, res, next) {
  const header = req.get('authorization');
  const match = typeof header === 'string' && /^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/i.exec(header);
  if (!match || header.length > 4096) throw new AppError(401, 'UNAUTHENTICATED', 'Autenticación requerida.');
  req.auth = await req.services.authService.authenticate(match[1]);
  next();
};
