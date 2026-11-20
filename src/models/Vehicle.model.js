const { DataTypes } = require('sequelize');
const { id, text, integer, foreignKey, flag, timestamps, choice, modelOptions } = require('./model-helpers');
const { assertVehicleImages } = require('../services/vehicle-rules');

// El registro central inyecta la misma instancia Sequelize en cada modelo.
module.exports = function defineVehicle(sequelize) {
  const Vehicle = sequelize.define('Vehicle', {
    id: id(), categoryId: foreignKey('Categories'), brand: text(80), model: text(100),
    version: {
      ...text(100, true),
      set(value) { this.setDataValue('version', typeof value === 'string' ? value.trim() || null : value); },
    },
    name: {
      type: DataTypes.VIRTUAL,
      get() { return [this.brand, this.model, this.version].filter(Boolean).join(' ').trim().replace(/\s+/g, ' '); },
      set() { throw new Error('name es derivado; no es un campo editable.'); },
    },
    year: { type: DataTypes.SMALLINT, allowNull: false, validate: { isInt: true, min: 1, max: 9999 } },
    condition: choice(10, ['ZERO_KM', 'USED']),
    price: {
      type: DataTypes.DECIMAL(12, 2), allowNull: false,
      validate: {
        decimalRange(value) {
          if (!/^\d{1,10}(\.\d{1,2})?$/.test(String(value))) throw new Error('Precio fuera de DECIMAL(12,2).');
        },
      },
      get() {
        const value = this.getDataValue('price');
        if (value === null || value === undefined) return value;
        const [whole, fraction = ''] = String(value).split('.');
        return `${whole}.${fraction.padEnd(2, '0')}`;
      },
    },
    description: text(4000), fuelType: text(40), transmission: text(40), mileage: integer(0),
    active: flag(true), available: flag(true), featured: flag(false), ...timestamps(),
  }, { ...modelOptions('Vehicles'),
    indexes: [{ name: 'IX_Vehicles_Category_Active_Id', fields: ['categoryId', 'active', 'id'] }],
    hooks: {
      beforeCreate(vehicle, options) {
        assertVehicleImages(vehicle.images);
        if (!options.transaction || !options.include?.some((entry) => entry.association?.as === 'images')) {
          throw new Error('Crear vehículo con include images dentro de una transacción administrada.');
        }
      },
      beforeBulkCreate() { throw new Error('Usar creación individual transaccional con imágenes.'); },
    },
  });
  return Vehicle;
};
