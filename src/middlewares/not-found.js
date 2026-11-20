const AppError = require('../errors/app-error');
module.exports = (req, res, next) => next(new AppError(404, 'NOT_FOUND', 'Ruta no encontrada.'));
