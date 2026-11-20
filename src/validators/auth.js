const { body, validationResult, matchedData } = require('express-validator');
const AppError = require('../errors/app-error');

const text = (field, max) => body(field).isString().bail().trim().custom((value) => value.length > 0 && value.length <= max);
const email = () => body('email').isString().bail().trim().toLowerCase().isLength({ max: 254 }).bail().isEmail();
const password = (field, minimum = 12) => body(field).isString().bail().custom((value) =>
  Array.from(value).length >= minimum && /\S/.test(value) && Buffer.byteLength(value, 'utf8') <= 72);
const phone = () => text('phone', 30).matches(/^[+\d() .-]+$/).custom((value) => /\d/.test(value));

function validate(fields, chains, { partial = false, empty = false } = {}) {
  return [
    (req, res, next) => {
      const input = req.body === undefined && empty ? {} : req.body;
      if (!input || Array.isArray(input) || typeof input !== 'object' ||
          Object.keys(input).some((key) => !fields.includes(key)) || Object.keys(req.query).length ||
          (partial && !['name', 'surname', 'email', 'phone'].some((key) => Object.hasOwn(input, key)))) {
        return next(new AppError(422, 'VALIDATION_ERROR', 'Cuerpo o parámetros inválidos.'));
      }
      req.body = input;
      next();
    },
    ...chains,
    (req, res, next) => {
      if (!validationResult(req).isEmpty()) return next(new AppError(422, 'VALIDATION_ERROR', 'Revisá los campos requeridos, tipos, formatos y longitudes.'));
      req.validated = matchedData(req, { locations: ['body'] });
      if (partial && req.validated.email !== undefined && req.validated.email !== req.auth.email && !req.validated.currentPassword) {
        return next(new AppError(422, 'VALIDATION_ERROR', 'Se requiere currentPassword para cambiar email.'));
      }
      next();
    },
  ];
}

module.exports = {
  register: () => validate(['name', 'surname', 'email', 'phone', 'password'], [text('name', 80), text('surname', 80), email(), phone(), password('password')]),
  login: () => validate(['email', 'password'], [email(), password('password', 1)]),
  forgot: () => validate(['email'], [email()]),
  reset: () => validate(['token', 'newPassword'], [body('token').isString().bail().matches(/^[a-f0-9]{64}$/), password('newPassword')]),
  profile: () => validate(['name', 'surname', 'email', 'phone', 'currentPassword'], [
    text('name', 80).optional(), text('surname', 80).optional(), email().optional(), phone().optional(), password('currentPassword', 1).optional(),
  ], { partial: true }),
  empty: () => validate([], [], { empty: true }),
};
