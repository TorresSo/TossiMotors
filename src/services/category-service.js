const AppError = require('../errors/app-error');
const serialize = require('../serializers/category');

class CategoryService {
  constructor({ categories, unitOfWork }) { Object.assign(this, { categories, unitOfWork }); }
  async list(publicOnly) { return (await this.categories.list(publicOnly)).map(serialize); }
  async existing(id, transaction) {
    const row = await this.categories.findById(id, transaction);
    if (!row) throw new AppError(404, 'NOT_FOUND', 'Categoría no encontrada.');
    return row;
  }
  async unique(name, id, transaction) {
    if (name === undefined) return;
    const other = await this.categories.findByName(name, transaction);
    if (other && other.id !== id) throw new AppError(409, 'CONFLICT', 'El nombre de categoría ya existe.');
  }
  create(input) {
    return this.unitOfWork.run('category-create', async (transaction) => {
      await this.unique(input.name, undefined, transaction);
      return serialize(await this.categories.create({ description: null, active: true, ...input }, transaction));
    });
  }
  update(id, input) {
    return this.unitOfWork.run(`category:${id}`, async (transaction) => {
      await this.existing(id, transaction);
      await this.unique(input.name, id, transaction);
      return serialize(await this.categories.update(id, input, transaction));
    });
  }
  delete(id) {
    return this.unitOfWork.run(`category:${id}`, async (transaction) => {
      await this.existing(id, transaction);
      if (await this.categories.countVehicles(id, transaction)) throw new AppError(409, 'CONFLICT', 'La categoría tiene vehículos asociados.');
      // La FK NO ACTION es la última defensa frente a un alta concurrente.
      await this.categories.delete(id, transaction);
    });
  }
}
module.exports = CategoryService;
