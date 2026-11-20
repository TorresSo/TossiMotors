const { DataTypes } = require('sequelize');
const { text, timestamps, email, modelOptions } = require('./model-helpers');

// El registro central inyecta la misma instancia Sequelize en cada modelo.
module.exports = function defineBusinessInfo(sequelize) {
  const BusinessInfo = sequelize.define('BusinessInfo', {
    id: { type: DataTypes.INTEGER, primaryKey: true, allowNull: false, defaultValue: 1, validate: { isInt: true, isIn: [[1]] } },
    businessName: text(120), description: text(4000), address: text(250), phone: text(30), email: email(),
    openingHours: text(500), whatsapp: text(30, true), instagram: text(2048, true), ...timestamps(),
  }, modelOptions('BusinessInfo'));
  return BusinessInfo;
};
