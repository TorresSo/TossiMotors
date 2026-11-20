const { fields } = require('../serializers/business-info');
class BusinessInfoRepository {
  constructor(model) { this.model = model; }
  find(transaction) { return this.model.findByPk(1, { attributes: fields, transaction }); }
  create(data, transaction) { return this.model.create({ ...data, id: 1 }, { transaction }); }
  async update(data, transaction) {
    await this.model.update(data, { where: { id: 1 }, transaction });
    return this.find(transaction);
  }
}
module.exports = BusinessInfoRepository;
