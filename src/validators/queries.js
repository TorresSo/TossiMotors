const { fail, shape, text, email, integer, parameter } = require('./contact-input');
const { STATUSES } = require('../services/query-service');
const AppError = require('../errors/app-error');
const SORT_FIELDS = Object.freeze(['id', 'createdAt', 'updatedAt']);
const status = (value) => { if (!STATUSES.includes(value)) fail(); return value; };

function validate(mode) {
  return (req, res, next) => {
    shape(req.query, mode === 'list' ? ['status', 'page', 'limit', 'sortBy', 'sortOrder'] : []);
    const data = {};
    if (req.params.id !== undefined) data.id = parameter(req.params.id);
    if (mode === 'create') {
      shape(req.body, ['name', 'email', 'phone', 'subject', 'message', 'vehicleId']);
      data.body = {};
      const details = [];
      const read = (field, parse, message) => {
        try { data.body[field] = parse(req.body[field]); }
        catch (error) {
          if (!(error instanceof AppError)) throw error;
          details.push({ field, message });
        }
      };
      read('name', (value) => text(value, 160), 'Ingresá un nombre de hasta 160 caracteres.');
      read('email', email, 'Ingresá un email válido de hasta 254 caracteres.');
      read('subject', (value) => text(value, 160), 'Ingresá un asunto de hasta 160 caracteres.');
      read('message', (value) => text(value, 4000), 'Ingresá un mensaje de hasta 4000 caracteres.');
      if (req.body.phone !== undefined) read('phone', (value) => value === null ? null : text(value, 30), 'Ingresá un teléfono de hasta 30 caracteres u omitilo.');
      if (req.body.vehicleId !== undefined) read('vehicleId', (value) => value === null ? null : integer(value), 'Seleccioná un vehículo válido.');
      if (details.length) throw new AppError(400, 'VALIDATION_ERROR', 'Revisá los campos indicados.', details);
    } else if (mode === 'status') {
      shape(req.body, ['status']);
      data.body = { status: status(req.body.status) };
    } else {
      shape(req.body === undefined ? {} : req.body, []);
      if (mode === 'list') {
        const q = req.query;
        data.filters = { page: parameter(q.page, 1), limit: parameter(q.limit, 20, 100), sortBy: q.sortBy ?? 'createdAt', sortOrder: q.sortOrder ?? 'desc' };
        if (!SORT_FIELDS.includes(data.filters.sortBy) || !['asc', 'desc'].includes(data.filters.sortOrder) || (data.filters.page - 1) * data.filters.limit > 2147483647) fail();
        if (q.status !== undefined) data.filters.status = status(q.status);
      }
    }
    req.validated = data;
    next();
  };
}
module.exports = { validate, SORT_FIELDS };
