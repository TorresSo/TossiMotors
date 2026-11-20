const { Sequelize } = require('sequelize');
const { readConfig } = require('../config/env');

let connection;

function getConnection() {
  if (!connection) {
    const db = readConfig().database;
    connection = new Sequelize(db.name, db.username, db.password, {
      dialect: 'mssql',
      host: db.host,
      ...(db.port ? { port: db.port } : {}),
      logging: false,
      pool: { max: 5, min: 0, acquire: 15000, idle: 10000 },
      retry: { max: 0 },
      dialectOptions: {
        options: {
          encrypt: db.encrypt,
          trustServerCertificate: db.trustServerCertificate,
          useUTC: true,
          connectTimeout: 10000,
          requestTimeout: 15000,
          ...(db.instance ? { instanceName: db.instance } : {}),
        },
      },
    });
  }
  return connection;
}

async function closeConnection() {
  if (connection) {
    await connection.close();
    connection = undefined;
  }
}

module.exports = { getConnection, closeConnection };
