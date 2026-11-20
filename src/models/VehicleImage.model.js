const { id, text, integer, foreignKey, timestamps, choice, modelOptions } = require('./model-helpers');
const { assertVehicleImages } = require('../services/vehicle-rules');

// El registro central inyecta la misma instancia Sequelize en cada modelo.
module.exports = function defineVehicleImage(sequelize) {
  const VehicleImage = sequelize.define('VehicleImage', {
    id: id(), vehicleId: foreignKey('Vehicles', false, 'CASCADE'),
    imageUrl: { ...text(2048), validate: { len: [1, 2048], https(value) { assertVehicleImages([{ imageUrl: value }]); } } },
    imageType: choice(20, ['PHOTO'], 'PHOTO'), displayOrder: integer(0), ...timestamps(),
  }, { ...modelOptions('VehicleImages'), indexes: [{ name: 'UQ_VehicleImages_Vehicle_Order', unique: true, fields: ['vehicleId', 'displayOrder'] }] });
  return VehicleImage;
};
