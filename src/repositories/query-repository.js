const { TableHints } = require('sequelize');
const { fields } = require('../serializers/query');

class QueryRepository {
  constructor(models) { this.models = models; }
  includeVehicle() { return [{ model: this.models.Vehicle, as: 'vehicle', attributes: ['id', 'brand', 'model', 'version'], required: false }]; }
  list(filters) {
    const order = [[filters.sortBy, filters.sortOrder.toUpperCase()]];
    if (filters.sortBy !== 'id') order.push(['id', 'DESC']);
    return this.models.Query.findAndCountAll({ attributes: fields, where: filters.status ? { status: filters.status } : {},
      include: this.includeVehicle(), order, limit: filters.limit, offset: (filters.page - 1) * filters.limit });
  }
  findById(id, transaction) {
    return this.models.Query.findByPk(id, { attributes: fields, include: this.includeVehicle(), transaction });
  }
  async findConsultableVehicle(id, transaction) {
    // HOLDLOCK conserva vehículo y categoría hasta confirmar el alta de la consulta.
    const row = await this.models.Vehicle.findByPk(id, { attributes: ['id', 'categoryId', 'active'], tableHint: TableHints.HOLDLOCK, transaction });
    if (!row || !row.active) return null;
    const category = await this.models.Category.findByPk(row.categoryId, { attributes: ['id', 'active'], tableHint: TableHints.HOLDLOCK, transaction });
    return category?.active ? row : null;
  }
  create(data, transaction) { return this.models.Query.create(data, { transaction }); }
  async updateStatus(id, status, transaction) {
    await this.models.Query.update({ status }, { where: { id }, transaction });
    return this.findById(id, transaction);
  }
  delete(id, transaction) { return this.models.Query.destroy({ where: { id }, transaction }); }
}
module.exports = QueryRepository;
