const { spawnSync } = require('node:child_process');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const runners = ['test-auth-sql.js', 'test-categories-sql.js', 'test-vehicles-sql.js', 'test-contact-sql.js'];
const unsafeNames = ['', 'TossiMotors', 'TossiMotors_production', 'otra_test', 'TossiMotors_test;DROP'];

function invoke(script, args = [], database = '') {
  return spawnSync(process.execPath, [path.join(root, 'scripts', script), ...args], {
    cwd: root, encoding: 'utf8', timeout: 10000,
    env: { ...process.env, DB_NAME: database },
  });
}

test.each(unsafeNames)('constraints runner rechaza base no autorizable %j antes de invocar sqlcmd', (database) => {
  const result = invoke('test-sql.js', ['servidor-que-no-debe-usarse', ...(database ? [database] : [])]);
  expect(result.error).toBeUndefined();
  expect(result.status).toBe(1);
  expect(result.stdout).toBe('');
  expect(result.stderr).toContain('Requiere una base separada de pruebas ya autorizada');
  expect(result.stderr).not.toMatch(/SQL Server|Login timeout|spawnSync sqlcmd/);
});

test.each(runners.flatMap((runner) => unsafeNames.map((database) => [runner, database])))('%s rechaza DB_NAME=%j antes de iniciar Jest/SQL', (runner, database) => {
  const result = invoke(runner, [], database);
  expect(result.error).toBeUndefined();
  expect(result.status).toBe(1);
  expect(result.stdout).toBe('');
  expect(result.stderr).toMatch(/^Configurar DB_NAME=TossiMotors_/);
  expect(result.stderr).not.toMatch(/Test Suites|Sequelize|FAIL/);
});
