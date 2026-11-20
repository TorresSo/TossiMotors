const AppError = require('../errors/app-error');
const serialize = require('../serializers/business-info');
class BusinessInfoService {
  constructor({ businessInfo, unitOfWork }) { Object.assign(this, { businessInfo, unitOfWork }); }
  async existing(transaction) {
    const row = await this.businessInfo.find(transaction);
    if (!row) throw new AppError(404, 'NOT_FOUND', 'Información institucional no encontrada.');
    return row;
  }
  async get() { return serialize(await this.existing()); }
  create(input) {
    return this.unitOfWork.run('business-info', async (transaction) => {
      if (await this.businessInfo.find(transaction)) throw new AppError(409, 'CONFLICT', 'La información institucional ya existe.');
      return serialize(await this.businessInfo.create({ whatsapp: null, instagram: null, ...input }, transaction));
    });
  }
  update(input) {
    return this.unitOfWork.run('business-info', async (transaction) => {
      await this.existing(transaction);
      return serialize(await this.businessInfo.update(input, transaction));
    });
  }
}
module.exports = BusinessInfoService;
