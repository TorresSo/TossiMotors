const isEmail = require('validator/lib/isEmail');
const AppError = require('../errors/app-error');

const fail = () => { throw new AppError(400, 'VALIDATION_ERROR', 'Revisá campos, tipos, formatos y límites.'); };
function shape(value, allowed) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).some((key) => !allowed.includes(key))) fail();
}
function text(value, max) {
  if (typeof value !== 'string') fail();
  const result = value.trim();
  if (!result || result.length > max || result.includes('\0')) fail();
  return result;
}
function email(value) {
  const result = text(value, 254).toLowerCase();
  if (!isEmail(result)) fail();
  return result;
}
function integer(value) {
  if (!Number.isInteger(value) || value < 1 || value > 2147483647) fail();
  return value;
}
function parameter(value, fallback, max = 2147483647) {
  if (value === undefined) return fallback;
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) fail();
  const result = integer(Number(value));
  if (result > max) fail();
  return result;
}
module.exports = { fail, shape, text, email, integer, parameter };
