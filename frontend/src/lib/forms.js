import isEmail from 'validator/lib/isEmail.js';
export function queryInput(values, vehicleId) {
  const body = Object.fromEntries(['name', 'email', 'subject', 'message'].map((key) => [key, values[key].trim()]));
  body.email = body.email.toLowerCase();
  if (values.phone.trim()) body.phone = values.phone.trim();
  if (vehicleId !== undefined) body.vehicleId = vehicleId;
  return body;
}
export function validateQuery(values) {
  const errors = {};
  for (const [key, label, max] of [['name', 'nombre', 160], ['subject', 'asunto', 160], ['message', 'mensaje', 4000]]) {
    if (!values[key].trim() || values[key].trim().length > max || values[key].includes('\0')) errors[key] = `Ingresá un ${label} de hasta ${max} caracteres.`;
  }
  if (values.email.trim().length > 254 || !isEmail(values.email.trim())) errors.email = 'Ingresá un email válido.';
  if (values.phone.trim().length > 30 || values.phone.includes('\0')) errors.phone = 'El teléfono admite hasta 30 caracteres.';
  return errors;
}
export function fieldErrors(error, allowed) {
  return Object.fromEntries((Array.isArray(error.details) ? error.details : [])
    .filter((item) => allowed.includes(item?.field) && typeof item.message === 'string')
    .map(({ field, message }) => [field, message]));
}
export function validateLogin({ email, password }) {
  const errors = {};
  if (email.trim().length > 254 || !isEmail(email.trim())) errors.email = 'Ingresá un email válido.';
  if (!password.trim() || new TextEncoder().encode(password).length > 72) errors.password = 'Ingresá tu contraseña (hasta 72 bytes).';
  return errors;
}
