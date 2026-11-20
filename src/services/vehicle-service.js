const AppError = require('../errors/app-error');
const { assertVehicleImages } = require('./vehicle-rules');
const serialize = require('../serializers/vehicle');

class VehicleService {
  constructor({ vehicles, unitOfWork }) { Object.assign(this, { vehicles, unitOfWork }); }
  images(input) {
    assertVehicleImages(input);
    // Una principal (posición cero), sin aceptar órdenes ni banderas contradictorias.
    return input.map((image, displayOrder) => ({ imageUrl: image.imageUrl, imageType: 'PHOTO', displayOrder }));
  }
  async category(id, transaction, previousId) {
    const category = await this.vehicles.findCategory(id, transaction);
    if (!category) throw new AppError(422, 'VALIDATION_ERROR', 'La categoría no existe.');
    if (!category.active && id !== previousId) throw new AppError(409, 'CONFLICT', 'La categoría está inactiva.');
  }
  async existing(id, publicOnly, transaction) {
    const row = await this.vehicles.findById(id, publicOnly, transaction);
    if (!row) throw new AppError(404, 'NOT_FOUND', 'Vehículo no encontrado.');
    return row;
  }
  async list(filters, actor) {
    const { rows, count } = await this.vehicles.list(filters, actor?.role !== 'ADMIN');
    return { data: rows.map(serialize), meta: { page: filters.page, limit: filters.limit, total: count } };
  }
  async get(id, actor) { return serialize(await this.existing(id, actor?.role !== 'ADMIN')); }
  create(input) {
    return this.unitOfWork.run('vehicle-create', async (transaction) => {
      const { images, ...data } = input;
      await this.category(data.categoryId, transaction);
      return serialize(await this.vehicles.create({ version: null, mileage: 0, active: true, available: true, ...data }, this.images(images), transaction));
    });
  }
  update(id, input) {
    return this.unitOfWork.run(`vehicle:${id}`, async (transaction) => {
      const previous = await this.existing(id, false, transaction);
      const { images, ...data } = input;
      if (data.categoryId !== undefined) await this.category(data.categoryId, transaction, previous.categoryId);
      const updatedImages = images === undefined ? undefined : this.images(images);
      assertVehicleImages(images === undefined ? previous.images : updatedImages);
      return serialize(await this.vehicles.update(id, data, updatedImages, transaction));
    });
  }
  delete(id) {
    return this.unitOfWork.run(`vehicle:${id}`, async (transaction) => {
      await this.existing(id, false, transaction);
      await this.vehicles.delete(id, transaction);
    });
  }
}
module.exports = VehicleService;
