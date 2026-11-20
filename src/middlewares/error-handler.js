const { ConnectionError, UniqueConstraintError, ForeignKeyConstraintError, ValidationError } = require('sequelize');
const AppError = require('../errors/app-error');

function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  let safe = new AppError(500, 'INTERNAL_ERROR', 'Ocurrió un error interno.');
  if (error instanceof AppError) safe = error;
  else if (error instanceof URIError && error.status === 400) safe = new AppError(400, 'INVALID_URL', 'URL inválida.');
  else if (error.type === 'entity.parse.failed') safe = new AppError(400, 'INVALID_JSON', 'JSON inválido.');
  else if (error.type === 'entity.too.large') safe = new AppError(413, 'PAYLOAD_TOO_LARGE', 'El cuerpo supera el límite permitido.');
  else if (['charset.unsupported', 'encoding.unsupported'].includes(error.type)) safe = new AppError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Codificación no admitida.');
  else if (error instanceof ConnectionError) safe = new AppError(503, 'DEPENDENCY_UNAVAILABLE', 'Dependencia no disponible.');
  else if (error instanceof UniqueConstraintError || error instanceof ForeignKeyConstraintError) safe = new AppError(409, 'CONFLICT', 'La operación entra en conflicto con los datos existentes.');
  else if (error instanceof ValidationError) safe = new AppError(422, 'VALIDATION_ERROR', 'Datos inválidos.');
  res.status(safe.status).json({ error: { code: safe.code, message: safe.message,
    ...(safe.details ? { details: safe.details.map(({ field, message }) => ({ field, message })) } : {}),
    requestId: req.requestId } });
}

module.exports = errorHandler;
