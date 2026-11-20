const fields = ['id', 'businessName', 'description', 'address', 'phone', 'email', 'instagram', 'whatsapp', 'openingHours', 'createdAt', 'updatedAt'];
module.exports = (row) => Object.fromEntries(fields.map((key) => [key, row[key]]));
module.exports.fields = fields;
