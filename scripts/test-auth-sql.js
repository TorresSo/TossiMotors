const { spawnSync } = require('node:child_process');
// Variables de acceso en el entorno. No genera ni copia .env con secretos.
if (!/^TossiMotors_[A-Za-z0-9_]*test$/i.test(process.env.DB_NAME || '')) {
  console.error('Configurar DB_NAME=TossiMotors_auth_test y credenciales de una base de pruebas con esquema y sin usuarios.');
  process.exit(1);
}
const result = spawnSync(process.execPath, [require.resolve('jest/bin/jest'), '--runInBand', 'tests/auth-sql.integration.test.js'], {
  stdio: 'inherit', env: { ...process.env, RUN_SQL_AUTH_TESTS: '1', NODE_ENV: 'test' },
});
process.exit(result.status ?? 1);
