const AppError = require('../errors/app-error');
const fail = () => { throw new AppError(422, 'VALIDATION_ERROR', 'Revisá campos, tipos y límites de la categoría.'); };
function shape(value, allowed) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).some((key) => !allowed.includes(key))) fail();
}
function text(value, max) {
  if (typeof value !== 'string') fail();
  const result = value.trim();
  if (!result || result.length > max || result.includes('\0')) fail();
  return result;
}
function validate(mode) {
  return (req, res, next) => {
    shape(req.query, []);
    const data = {};
    if (req.params.id !== undefined) {
      if (!/^[1-9]\d*$/.test(req.params.id) || Number(req.params.id) > 2147483647) fail();
      data.id = Number(req.params.id);
    }
    const writes = ['create', 'patch'].includes(mode);
    const body = req.body === undefined && !writes ? {} : req.body;
    shape(body, writes ? ['name', 'description', 'active'] : []);
    if (writes) {
      if (!Object.keys(body).length || (mode === 'create' && !Object.hasOwn(body, 'name'))) fail();
      data.body = {};
      for (const [key, value] of Object.entries(body)) {
        if (key === 'active') { if (typeof value !== 'boolean') fail(); data.body.active = value; }
        else if (key === 'description' && value === null) data.body.description = null;
        else data.body[key] = text(value, key === 'name' ? 80 : 500);
      }
    }
    req.validated = data;
    next();
  };
}
module.exports = { validate };
