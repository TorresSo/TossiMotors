const { id, text, integer, flag, timestamps, choice, email, modelOptions } = require('./model-helpers');

// El registro central inyecta la misma instancia Sequelize en cada modelo.
module.exports = function defineUser(sequelize) {
  const User = sequelize.define('User', {
    id: id(), name: text(80), surname: text(80),
    email: {
      ...email(), unique: 'UQ_Users_Email',
      set(value) { this.setDataValue('email', typeof value === 'string' ? value.trim().toLowerCase() : value); },
    },
    phone: text(30), passwordHash: text(255),
    role: choice(16, ['ADMIN'], 'ADMIN'), active: flag(true), tokenVersion: integer(0), ...timestamps(),
  }, { ...modelOptions('Users'), defaultScope: { attributes: { exclude: ['passwordHash'] } } });
  User.prototype.toJSON = function toJSON() {
    const value = { ...this.get({ plain: true }) };
    delete value.passwordHash;
    return value;
  };
  return User;
};
