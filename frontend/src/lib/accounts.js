import isEmail from 'validator/lib/isEmail.js';
export const accountFields = ['name', 'surname', 'email', 'phone'];
export function accountInput(values, fields) {
  return Object.fromEntries(fields.map(field => [field, /password/i.test(field) || field === 'token' ? values[field] : field === 'email' ? values[field].trim().toLowerCase() : values[field].trim()]));
}
export function validateAccount(values, fields) {
  const errors = {};
  for (const field of fields) {
    const value = values[field] || ''; const trimmed = value.trim();
    if (['name', 'surname'].includes(field) && (!trimmed || Array.from(trimmed).length > 80)) errors[field] = 'Completá este campo con hasta 80 caracteres.';
    if (field === 'email' && (trimmed.length > 254 || !isEmail(trimmed))) errors[field] = 'Ingresá un correo válido.';
    if (field === 'phone' && (trimmed.length > 30 || !/^[+\d() .-]+$/.test(trimmed) || !/\d/.test(trimmed))) errors[field] = 'Ingresá un teléfono de hasta 30 caracteres, con números y separadores.';
    if (/password/i.test(field) && (!/\S/.test(value) || Array.from(value).length < (field === 'currentPassword' ? 1 : 12) || new TextEncoder().encode(value).length > 72)) errors[field] = field === 'currentPassword' ? 'Ingresá tu contraseña actual (hasta 72 bytes).' : 'Usá al menos 12 caracteres y como máximo 72 bytes UTF-8.';
    if (field === 'token' && !/^[a-f0-9]{64}$/.test(value)) errors[field] = 'Pegá el token de 64 caracteres del correo, sin espacios.';
  }
  return errors;
}
