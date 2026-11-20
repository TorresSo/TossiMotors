const { DataTypes } = require('sequelize');

// Atributos compartidos: mantienen los tipos y restricciones del diccionario SQL.
const id = () => ({ type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true, allowNull: false });
const text = (length, nullable = false) => ({
  type: DataTypes.STRING(length), allowNull: nullable,
  validate: {
    len: [nullable ? 0 : 1, length],
    notBlank(value) { if (!nullable && (typeof value !== 'string' || !value.trim())) throw new Error('Texto obligatorio.'); },
  },
});
const integer = (defaultValue) => ({
  type: DataTypes.INTEGER, allowNull: false,
  ...(defaultValue === undefined ? {} : { defaultValue }),
  validate: { isInt: true, min: 0 },
});
const foreignKey = (table, nullable = false, onDelete = 'NO ACTION') => ({
  type: DataTypes.INTEGER, allowNull: nullable,
  references: { model: { tableName: table, schema: 'dbo' }, key: 'id' },
  onDelete, onUpdate: 'NO ACTION', validate: { isInt: true, min: 1 },
});
const flag = (value) => ({ type: DataTypes.BOOLEAN, allowNull: false, defaultValue: value });
const date = (nullable = false) => ({ type: DataTypes.DATE(3), allowNull: nullable });
const timestamps = () => ({ createdAt: date(), updatedAt: date() });
const choice = (length, values, defaultValue) => ({
  ...text(length), ...(defaultValue ? { defaultValue } : {}), validate: { isIn: [values] },
});
const email = () => ({ ...text(254), validate: { isEmail: true, len: [1, 254] } });

function modelOptions(tableName) {
  return { schema: 'dbo', tableName, freezeTableName: true, timestamps: true };
}

module.exports = { id, text, integer, foreignKey, flag, date, timestamps, choice, email, modelOptions };
