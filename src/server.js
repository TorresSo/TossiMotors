const { loadEnv, readConfig } = require('./config/env');
const { getConnection, closeConnection } = require('./database/connection');
const defineModels = require('./models');
const app = require('./app');
const { readAuthConfig } = require('./config/auth');
const { getServices } = require('./container');

async function start() {
  loadEnv();
  const config = readConfig();
  const authConfig = readAuthConfig();
  const sequelize = getConnection();
  defineModels(sequelize);
  try {
    await sequelize.authenticate();
    getServices();
    if (!authConfig.smtp) console.warn('SMTP no configurado: recuperación no podrá entregar correos.');
    const server = await new Promise((resolve, reject) => {
      const listener = app.listen(config.port, config.host, () => resolve(listener));
      listener.once('error', reject);
    });
    console.log(`Tossi Motors: http://${config.host}:${config.port}`);
    let stopping = false;
    const shutdown = () => {
      if (stopping) return;
      stopping = true;
      const timeout = setTimeout(() => process.exit(1), 10000).unref();
      server.close(async () => {
        try { await closeConnection(); }
        catch { process.exitCode = 1; }
        clearTimeout(timeout);
      });
    };
    process.once('SIGINT', shutdown);
    process.once('SIGTERM', shutdown);
    return server;
  } catch (error) {
    await closeConnection().catch(() => {});
    throw error;
  }
}

if (require.main === module) {
  start().catch((error) => {
    console.error(error.code === 'INVALID_CONFIG' ? error.message : 'No se pudo iniciar el servidor. Revisar conexión y configuración.');
    process.exitCode = 1;
  });
}
module.exports = { start };
