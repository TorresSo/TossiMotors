const { id, text, flag, timestamps, modelOptions } = require('./model-helpers');

// El registro central inyecta la misma instancia Sequelize en cada modelo.
module.exports = function defineCategory(sequelize) {
  const Category = sequelize.define('Category', {
    id: id(), name: {
      ...text(80), unique: 'UQ_Categories_Name',
      set(value) { this.setDataValue('name', typeof value === 'string' ? value.trim() : value); },
    }, description: text(500, true), active: flag(true), ...timestamps(),
  }, modelOptions('Categories'));
  return Category;
};
