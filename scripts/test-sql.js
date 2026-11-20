// Integración contra SQL Server real mediante la sesión Windows de sqlcmd.
// No instala drivers adicionales, crea usuarios ni almacena credenciales.
const { execFileSync } = require('node:child_process');
const assert = require('node:assert/strict');
const { Sequelize, DataTypes } = require('sequelize');
const defineModels = require('../src/models');
const server = process.argv[2];
const database = process.argv[3];
if (!server || !/^TossiMotors_[A-Za-z0-9_]*test$/i.test(database || '')) {
  console.error('Uso: npm run test:sql -- <servidor> <TossiMotors_test>. Requiere una base separada de pruebas ya autorizada, con esquema y precarga.');
  process.exit(1);
}
const args = ['-S', server, '-d', database, '-E', '-C', '-b', '-l', '10', '-t', '30', '-f', '65001'];
const sqlcmd = (extra) => execFileSync('sqlcmd', [...args, ...extra], { encoding: 'utf8', maxBuffer: 4 * 1024 * 1024 });
async function main() {
  console.log(sqlcmd(['-i', 'tests/sql/constraints.sql']).trim());
  const query = `SET NOCOUNT ON;
    SELECT t.name AS tableName,c.name AS columnName,ty.name AS typeName,
           c.max_length AS maxLength,c.precision,c.scale,c.is_nullable AS nullable,c.is_identity AS identityColumn
    FROM sys.tables t JOIN sys.columns c ON c.object_id=t.object_id
    JOIN sys.types ty ON c.user_type_id=ty.user_type_id
    WHERE SCHEMA_NAME(t.schema_id)='dbo' ORDER BY t.name,c.column_id FOR JSON PATH;`;
  const output = sqlcmd(['-y', '0', '-w', '65535', '-Q', query]);
  // sqlcmd clásico no permite combinar -h -1 con -y 0. Retirar su cabecera
  // y unir los fragmentos de FOR JSON (pueden venir en varias filas).
  const json = output.slice(output.indexOf('[{'), output.lastIndexOf('}]') + 2).replace(/\r?\n/g, '');
  const columns = JSON.parse(json);
  // Sólo metadatos: no se abre otra conexión ni se crea esquema con Sequelize.
  const sequelize = new Sequelize('metadata', 'unused', 'unused', { dialect: 'mssql', logging: false });
  try {
    const models = defineModels(sequelize);
    assert.equal(new Set(columns.map((c) => c.tableName)).size, 7);
    let checked = 0;
    for (const model of Object.values(models)) {
      const tableName = model.getTableName().tableName;
      const actual = columns.filter((column) => column.tableName === tableName);
      const attributes = Object.entries(model.rawAttributes).filter(([, attribute]) => !(attribute.type instanceof DataTypes.VIRTUAL));
      assert.equal(actual.length, attributes.length, tableName);
      for (const [name, attribute] of attributes) {
        const column = actual.find((item) => item.columnName === name);
        assert.ok(column, `${tableName}.${name}`);
        assert.equal(column.nullable, attribute.allowNull !== false, `${tableName}.${name}: nullability`);
        assert.equal(column.identityColumn, Boolean(attribute.autoIncrement), `${tableName}.${name}: identity`);
        let physicalType = column.typeName.toUpperCase();
        if (physicalType === 'INT') physicalType = 'INTEGER';
        if (['NVARCHAR', 'CHAR'].includes(physicalType)) physicalType += `(${column.maxLength / (column.typeName === 'nvarchar' ? 2 : 1)})`;
        if (physicalType === 'DECIMAL') physicalType += `(${column.precision},${column.scale})`;
        const modelType = attribute.type.toSql ? attribute.type.toSql() : attribute.type;
        assert.equal(String(modelType).replace(/\s/g, '').toUpperCase(), physicalType, `${tableName}.${name}: type`);
        if (physicalType === 'DATETIMEOFFSET') {
          assert.equal(column.scale, 3, `${tableName}.${name}: date precision`);
          assert.equal(attribute.type.options.length, 3);
        }
        checked++;
      }
    }
    console.log(`PASS: ${checked} columnas de 7 modelos coinciden con SQL Server (tipo, tamaño, precisión, nulabilidad e identidad).`);
  } finally { await sequelize.close(); }
}
main().catch((error) => {
  console.error(error.stdout?.trim() || error.message);
  process.exitCode = 1;
});
