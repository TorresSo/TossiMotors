class ResetTokenRepository {
  constructor(PasswordResetToken) { this.Token = PasswordResetToken; }
  findByHash(tokenHash, transaction) { return this.Token.unscoped().findOne({ where: { tokenHash }, transaction, raw: true }); }
  async create(data, transaction) { return (await this.Token.create(data, { transaction })).get({ plain: true }); }
  revokePending(userId, now, transaction) {
    return this.Token.update({ revokedAt: now }, { where: { userId, usedAt: null, revokedAt: null }, transaction });
  }
  revoke(id, now, transaction) {
    return this.Token.update({ revokedAt: now }, { where: { id, usedAt: null, revokedAt: null }, transaction });
  }
  consume(id, now, transaction) {
    return this.Token.update({ usedAt: now }, { where: { id, usedAt: null, revokedAt: null }, transaction });
  }
}
module.exports = ResetTokenRepository;
