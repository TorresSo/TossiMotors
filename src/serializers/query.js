const fields = ['id', 'name', 'email', 'phone', 'subject', 'message', 'status', 'vehicleId', 'createdAt', 'updatedAt'];
function admin(row) {
  const data = Object.fromEntries(fields.map((key) => [key, row[key]]));
  data.vehicle = row.vehicle ? { id: row.vehicle.id, brand: row.vehicle.brand, model: row.vehicle.model, version: row.vehicle.version } : null;
  return data;
}
function publicReceipt(row) { return { id: row.id, status: row.status, createdAt: row.createdAt }; }
module.exports = { admin, publicReceipt, fields };
