const { fail, shape, text, email } = require('./contact-input');
const lengths = { businessName: 120, description: 4000, address: 250, phone: 30, email: 254, openingHours: 500, whatsapp: 30, instagram: 2048 };
const optional = ['whatsapp', 'instagram'];
function validate(mode) {
  return (req, res, next) => {
    shape(req.query, []);
    const body = req.body === undefined && mode === 'get' ? {} : req.body;
    shape(body, mode === 'get' ? [] : Object.keys(lengths));
    const data = {};
    if (mode !== 'get') {
      if (!Object.keys(body).length || (mode === 'create' && Object.keys(lengths).some((key) => !optional.includes(key) && !Object.hasOwn(body, key)))) fail();
      for (const [key, value] of Object.entries(body)) {
        data[key] = optional.includes(key) && value === null ? null : key === 'email' ? email(value) : text(value, lengths[key]);
      }
    }
    req.validated = { body: data };
    next();
  };
}
module.exports = { validate };
