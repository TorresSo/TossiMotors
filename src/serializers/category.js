const fields = ['id', 'name', 'description', 'active', 'createdAt', 'updatedAt'];
module.exports = (row) => Object.fromEntries(fields.map((key) => [key, row[key]]));
module.exports.fields = fields;
