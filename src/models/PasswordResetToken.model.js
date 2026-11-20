const { id, foreignKey, date, modelOptions } = require('./model-helpers');

// El registro central inyecta la misma instancia Sequelize en cada modelo.
module.exports = function definePasswordResetToken(sequelize) {
  const PasswordResetToken = sequelize.define('PasswordResetToken', {
    id: id(), userId: foreignKey('Users', false, 'CASCADE'),
    tokenHash: { type: 'CHAR(64)', allowNull: false, unique: 'UQ_PasswordResetTokens_Hash', validate: { is: /^[a-f0-9]{64}$/ } },
    createdAt: date(), expiresAt: date(), usedAt: date(true), revokedAt: date(true),
  }, { ...modelOptions('PasswordResetTokens'),
    updatedAt: false,
    defaultScope: { attributes: { exclude: ['tokenHash'] } },
    indexes: [{ name: 'UQ_PasswordResetTokens_PendingUser', unique: true, fields: ['userId'], where: { usedAt: null, revokedAt: null } }],
    validate: {
      expiration() {
        if (this.createdAt && this.expiresAt && this.expiresAt <= this.createdAt) throw new Error('expiresAt debe ser posterior a createdAt.');
      },
    },
  });
  PasswordResetToken.prototype.toJSON = function toJSON() {
    const value = { ...this.get({ plain: true }) };
    delete value.tokenHash;
    return value;
  };
  return PasswordResetToken;
};
