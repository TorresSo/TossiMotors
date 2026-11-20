const { spawnSync } = require('node:child_process');
if (!/^TossiMotors_[A-Za-z0-9_]*test$/i.test(process.env.DB_NAME || '')) {
  console.error('Configurar DB_NAME=TossiMotors_contact_test y credenciales de una base exclusiva con esquema instalado y BusinessInfo vacío (sin seed).');
  process.exit(1);
}
const result = spawnSync(process.execPath, [require.resolve('jest/bin/jest'), '--runInBand', 'tests/contact-sql.integration.test.js'], {
  stdio: 'inherit', env: { ...process.env, RUN_SQL_CONTACT_TESTS: '1', NODE_ENV: 'test' },
});
process.exit(result.status ?? 1);
