const { rateLimit } = require('express-rate-limit');
const AppError = require('../errors/app-error');

module.exports = function authRateLimit(limit, windowMs = 15 * 60 * 1000) {
  return rateLimit({
    windowMs, limit, standardHeaders: 'draft-8', legacyHeaders: false,
    handler: (req, res, next) => next(new AppError(429, 'RATE_LIMITED', 'Demasiadas solicitudes. Intentá nuevamente más tarde.')),
  });
};
