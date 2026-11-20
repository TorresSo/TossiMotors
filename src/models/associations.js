// Se asocian después de definir todas las tablas para evitar importaciones circulares.
module.exports = function associateModels({ User, PasswordResetToken, Category, Vehicle, VehicleImage, Query }) {
  Category.hasMany(Vehicle, { as: 'vehicles', foreignKey: 'categoryId', onDelete: 'NO ACTION', onUpdate: 'NO ACTION' });
  Vehicle.belongsTo(Category, { as: 'category', foreignKey: 'categoryId', onDelete: 'NO ACTION', onUpdate: 'NO ACTION' });
  Vehicle.hasMany(VehicleImage, { as: 'images', foreignKey: 'vehicleId', onDelete: 'CASCADE', onUpdate: 'NO ACTION' });
  VehicleImage.belongsTo(Vehicle, { as: 'vehicle', foreignKey: 'vehicleId', onDelete: 'CASCADE', onUpdate: 'NO ACTION' });
  Vehicle.hasMany(Query, { as: 'queries', foreignKey: 'vehicleId', onDelete: 'SET NULL', onUpdate: 'NO ACTION' });
  Query.belongsTo(Vehicle, { as: 'vehicle', foreignKey: 'vehicleId', onDelete: 'SET NULL', onUpdate: 'NO ACTION' });
  User.hasMany(PasswordResetToken, { as: 'passwordResetTokens', foreignKey: 'userId', onDelete: 'CASCADE', onUpdate: 'NO ACTION' });
  PasswordResetToken.belongsTo(User, { as: 'user', foreignKey: 'userId', onDelete: 'CASCADE', onUpdate: 'NO ACTION' });
};
