const { Op, fn, col, where, TableHints } = require('sequelize');

class VehicleRepository {
  constructor(models) { this.models = models; }
  includes(publicOnly) {
    return [
      { model: this.models.Category, as: 'category', attributes: ['id', 'name', 'active'], required: true, ...(publicOnly ? { where: { active: true } } : {}) },
      { model: this.models.VehicleImage, as: 'images', separate: true, order: [['displayOrder', 'ASC'], ['id', 'ASC']] },
    ];
  }
  async list(filters, publicOnly) {
    const conditions = {};
    for (const key of ['categoryId', 'condition', 'available', 'active']) if (filters[key] !== undefined) conditions[key] = filters[key];
    if (publicOnly) conditions.active = true;
    if (filters.q) {
      const name = fn('CONCAT', col('Vehicle.brand'), ' ', col('Vehicle.model'), fn('COALESCE', fn('CONCAT', ' ', col('Vehicle.version')), ''));
      // CHARINDEX trata %, _ y [ como texto literal. Sequelize escapa q como valor.
      conditions[Op.or] = [name, ...['brand', 'model', 'version', 'description'].map((key) => col(`Vehicle.${key}`))]
        .map((field) => where(fn('CHARINDEX', filters.q, field), { [Op.gt]: 0 }));
    }
    const order = [[filters.sortBy, filters.sortOrder.toUpperCase()]];
    if (filters.sortBy !== 'id') order.push(['id', 'ASC']);
    return this.models.Vehicle.findAndCountAll({ where: conditions, include: this.includes(publicOnly), distinct: true,
      order, limit: filters.limit, offset: (filters.page - 1) * filters.limit });
  }
  findById(id, publicOnly = false, transaction) {
    return this.models.Vehicle.findOne({ where: { id, ...(publicOnly ? { active: true } : {}) }, include: this.includes(publicOnly), transaction });
  }
  findCategory(id, transaction) {
    // Conserva la categoría existente/activa hasta confirmar la escritura.
    return this.models.Category.findByPk(id, { transaction, tableHint: TableHints.HOLDLOCK });
  }
  async create(data, images, transaction) {
    const row = await this.models.Vehicle.create({ ...data, images }, { transaction, include: [{ model: this.models.VehicleImage, as: 'images' }] });
    return this.findById(row.id, false, transaction);
  }
  async update(id, data, images, transaction) {
    if (Object.keys(data).length) await this.models.Vehicle.update(data, { where: { id }, transaction });
    if (images !== undefined) {
      await this.models.VehicleImage.destroy({ where: { vehicleId: id }, transaction });
      // bulkCreate valida antes de completar automáticamente los timestamps.
      // El modelo y el DDL los exigen aun al reemplazar la galería.
      const now = new Date();
      await this.models.VehicleImage.bulkCreate(images.map((image) => ({ ...image, vehicleId: id, createdAt: now, updatedAt: now })), { transaction, validate: true });
    }
    return this.findById(id, false, transaction);
  }
  delete(id, transaction) { return this.models.Vehicle.destroy({ where: { id }, transaction }); }
}
module.exports = VehicleRepository;
