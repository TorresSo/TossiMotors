class UserRepository {
  constructor(User) { this.User = User; }
  count(transaction) { return this.User.count({ transaction }); }
  findByEmail(email, transaction) { return this.User.unscoped().findOne({ where: { email }, transaction, raw: true }); }
  findById(id, transaction) { return this.User.unscoped().findByPk(id, { transaction, raw: true }); }
  async create(data, transaction) { return (await this.User.create(data, { transaction })).get({ plain: true }); }
  async update(id, data, transaction) {
    await this.User.update(data, { where: { id }, transaction });
    return this.findById(id, transaction);
  }
  async incrementVersion(id, transaction) {
    await this.User.increment('tokenVersion', { by: 1, where: { id }, transaction });
    return this.findById(id, transaction);
  }
}
module.exports = UserRepository;
