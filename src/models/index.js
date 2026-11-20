const definitions = [
  require('./User.model'),
  require('./Category.model'),
  require('./Vehicle.model'),
  require('./VehicleImage.model'),
  require('./Query.model'),
  require('./BusinessInfo.model'),
  require('./PasswordResetToken.model'),
];
const associateModels = require('./associations');
const initialized = new WeakSet();

// Sólo registra modelos y asociaciones: no abre conexiones ni crea tablas.
function defineModels(sequelize) {
  if (initialized.has(sequelize)) return sequelize.models;
  definitions.forEach((define) => define(sequelize));
  associateModels(sequelize.models);
  initialized.add(sequelize);
  return sequelize.models;
}

module.exports = defineModels;
