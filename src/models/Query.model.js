const { id, text, foreignKey, timestamps, choice, email, modelOptions } = require('./model-helpers');

// El registro central inyecta la misma instancia Sequelize en cada modelo.
module.exports = function defineQuery(sequelize) {
  const Query = sequelize.define('Query', {
    id: id(), vehicleId: foreignKey('Vehicles', true, 'SET NULL'), name: text(160), email: email(),
    phone: text(30, true), subject: text(160), message: text(4000),
    status: choice(10, ['PENDING', 'READ', 'ANSWERED'], 'PENDING'), ...timestamps(),
  }, { ...modelOptions('Queries'), indexes: [
    { name: 'IX_Queries_VehicleId', fields: ['vehicleId'] },
    { name: 'IX_Queries_Status_CreatedAt_Id', fields: ['status', 'createdAt', 'id'] },
  ] });
  return Query;
};
