const { fields } = require('../serializers/category');

class CategoryRepository {
  constructor(models) { this.models = models; }
  list(publicOnly) {
    return this.models.Category.findAll({ attributes: fields, where: publicOnly ? { active: true } : {}, order: [['id', 'ASC']] });
  }
  findById(id, transaction) { return this.models.Category.findByPk(id, { attributes: fields, transaction }); }
  // La collation CI de SQL y UNIQUE resuelven también duplicados concurrentes.
  findByName(name, transaction) { return this.models.Category.findOne({ where: { name }, attributes: ['id'], transaction }); }
  countVehicles(categoryId, transaction) { return this.models.Vehicle.count({ where: { categoryId }, transaction }); }
  create(data, transaction) { return this.models.Category.create(data, { transaction }); }
  async update(id, data, transaction) {
    await this.models.Category.update(data, { where: { id }, transaction });
    return this.findById(id, transaction);
  }
  delete(id, transaction) { return this.models.Category.destroy({ where: { id }, transaction }); }
}
module.exports = CategoryRepository;
