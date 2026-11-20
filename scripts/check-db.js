const { loadEnv } = require('../src/config/env');
const { getConnection, closeConnection } = require('../src/database/connection');
async function main() {
  loadEnv();
  try {
    await getConnection().authenticate();
    console.log('Conexión SQL Server correcta. No se modificó el esquema.');
  } catch (error) {
    console.error(error.code === 'INVALID_CONFIG' ? error.message : 'No fue posible conectar a SQL Server.');
    process.exitCode = 1;
  } finally { await closeConnection(); }
}
main();
