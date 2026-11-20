const AppError = require('../errors/app-error');
module.exports = function authorize(role) {
  return (req, res, next) => {
    if (!req.auth) return next(new AppError(401, 'UNAUTHENTICATED', 'Autenticación requerida.'));
    if (req.auth.role !== role) return next(new AppError(403, 'FORBIDDEN', 'Permiso insuficiente.'));
    next();
  };
};
