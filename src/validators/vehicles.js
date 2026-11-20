const AppError = require('../errors/app-error');
const { assertVehicleImages } = require('../services/vehicle-rules');

const SORT_FIELDS = Object.freeze(['id', 'price', 'year', 'mileage', 'brand', 'model', 'createdAt']);
const fields = ['categoryId', 'brand', 'model', 'version', 'year', 'condition', 'price', 'description', 'fuelType', 'transmission', 'mileage', 'images'];
const required = fields.filter((key) => !['version', 'mileage'].includes(key));
const fail = () => { throw new AppError(422, 'VALIDATION_ERROR', 'Revisá campos, tipos, formatos y límites del vehículo.'); };
const object = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
function shape(value, allowed) {
  if (!object(value) || Object.keys(value).some((key) => !allowed.includes(key))) fail();
}
function integer(value, min = 1, max = 2147483647) {
  if (!Number.isInteger(value) || value < min || value > max) fail();
  return value;
}
function queryInteger(value, fallback, max = 2147483647) {
  if (value === undefined) return fallback;
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) fail();
  return integer(Number(value), 1, max);
}
function text(value, max, collapse = false) {
  if (typeof value !== 'string') fail();
  const result = collapse ? value.trim().replace(/\s+/g, ' ') : value.trim();
  if (!result || result.length > max || result.includes('\0')) fail();
  return result;
}
function condition(value) { if (!['ZERO_KM', 'USED'].includes(value)) fail(); return value; }
function bool(value) { if (typeof value !== 'boolean') fail(); return value; }
function queryBool(value) { if (!['true', 'false'].includes(value)) fail(); return value === 'true'; }
function images(value) {
  if (!Array.isArray(value) || value.length < 1 || value.length > 50) fail();
  const result = value.map((image) => {
    shape(image, ['imageUrl']);
    return { imageUrl: text(image.imageUrl, 2048) };
  });
  assertVehicleImages(result);
  return result;
}
function bodyData(body, mode) {
  const allowed = mode === 'create' ? [...fields, 'active', 'available'] : mode === 'patch' ? fields : [mode];
  shape(body, allowed);
  if (!Object.keys(body).length || (mode === 'create' && required.some((key) => !Object.hasOwn(body, key)))) fail();
  const result = {};
  for (const [key, value] of Object.entries(body)) {
    if (['active', 'available'].includes(key)) result[key] = bool(value);
    else if (key === 'categoryId') result[key] = integer(value);
    else if (key === 'year') result[key] = integer(value, 1, 9999);
    else if (key === 'mileage') result[key] = integer(value, 0);
    else if (key === 'condition') result[key] = condition(value);
    else if (key === 'price') {
      if (typeof value !== 'string' || !/^(0|[1-9]\d{0,9})\.\d{2}$/.test(value)) fail();
      result[key] = value;
    } else if (key === 'images') result[key] = images(value);
    else if (key === 'version' && (value === null || (typeof value === 'string' && !value.trim()))) result[key] = null;
    else result[key] = text(value, { brand: 80, model: 100, version: 100, description: 4000, fuelType: 40, transmission: 40 }[key], ['brand', 'model', 'version'].includes(key));
  }
  return result;
}
function validate(mode) {
  return (req, res, next) => {
    const query = req.query;
    shape(query, mode === 'list' ? ['q', 'categoryId', 'condition', 'available', 'active', 'page', 'limit', 'sortBy', 'sortOrder'] : []);
    const data = {};
    if (req.params.id !== undefined) data.id = queryInteger(req.params.id);
    if (['create', 'patch', 'active', 'available'].includes(mode)) data.body = bodyData(req.body, mode);
    else {
      shape(req.body === undefined ? {} : req.body, []);
      if (mode === 'list') {
        data.filters = { page: queryInteger(query.page, 1), limit: queryInteger(query.limit, 20, 100), sortBy: query.sortBy ?? 'id', sortOrder: query.sortOrder ?? 'asc' };
        if ((data.filters.page - 1) * data.filters.limit > 2147483647 || !SORT_FIELDS.includes(data.filters.sortBy) || !['asc', 'desc'].includes(data.filters.sortOrder)) fail();
        if (query.q !== undefined) data.filters.q = text(query.q, 200, true);
        if (query.categoryId !== undefined) data.filters.categoryId = queryInteger(query.categoryId);
        if (query.condition !== undefined) data.filters.condition = condition(query.condition);
        if (query.available !== undefined) data.filters.available = queryBool(query.available);
        if (query.active !== undefined) {
          if (req.auth?.role !== 'ADMIN') fail();
          data.filters.active = queryBool(query.active);
        }
      }
    }
    req.validated = data;
    next();
  };
}
module.exports = { validate, SORT_FIELDS };
