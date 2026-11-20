const AppError = require('../errors/app-error');
const serialize = require('../serializers/query');
const STATUSES = Object.freeze(['PENDING', 'READ', 'ANSWERED']);
class QueryService {
  constructor({ queries, unitOfWork }) { Object.assign(this, { queries, unitOfWork }); }
  async existing(id, transaction) {
    const row = await this.queries.findById(id, transaction);
    if (!row) throw new AppError(404, 'NOT_FOUND', 'Consulta no encontrada.');
    return row;
  }
  create(input) {
    const { name, email, phone = null, subject, message, vehicleId = null } = input;
    return this.unitOfWork.run(vehicleId === null ? 'query-create' : `vehicle:${vehicleId}`, async (transaction) => {
      if (vehicleId !== null && !await this.queries.findConsultableVehicle(vehicleId, transaction)) {
        throw new AppError(400, 'VALIDATION_ERROR', 'El vehículo no está disponible para consultas.', [
          { field: 'vehicleId', message: 'La publicación ya no está visible. Volvé al catálogo para elegir otra unidad.' },
        ]);
      }
      return serialize.publicReceipt(await this.queries.create({ name, email, phone, subject, message, vehicleId, status: 'PENDING' }, transaction));
    });
  }
  async list(filters) {
    const { rows, count } = await this.queries.list(filters);
    return { data: rows.map(serialize.admin), meta: { page: filters.page, limit: filters.limit, total: count } };
  }
  async get(id) { return serialize.admin(await this.existing(id)); }
  updateStatus(id, status) {
    if (!STATUSES.includes(status)) throw new AppError(400, 'VALIDATION_ERROR', 'Estado de consulta inválido.');
    return this.unitOfWork.run(`query:${id}`, async (transaction) => {
      await this.existing(id, transaction);
      return serialize.admin(await this.queries.updateStatus(id, status, transaction));
    });
  }
  delete(id) {
    return this.unitOfWork.run(`query:${id}`, async (transaction) => {
      await this.existing(id, transaction);
      await this.queries.delete(id, transaction);
    });
  }
}
module.exports = QueryService;
module.exports.STATUSES = STATUSES;
