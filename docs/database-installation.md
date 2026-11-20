# Instalación de SQL Server

Los scripts crean físicamente base, tablas y precarga. Sequelize usa ese esquema sin sincronización automática. Ver [diccionario](data-model.md) y [README](../README.md).

## Destino y acceso

001/002/003 contienen el destino literal `TossiMotors`. `sqlcmd -d OtraBase` no reemplaza sus `USE`. Ejecutarlos con una cuenta de instalación autorizada, únicamente cuando la base no existe. El backend necesita un login SQL autorizado en la base, configurado con DB_USER/DB_PASSWORD; no requiere permisos para crear/alterar esquema.

`TossiMotors` ya existía y se preservó. Después, el usuario creó y autorizó la base separada `TossiMotors_tpo_test`: allí se aplicaron copias de 001/002/003 con todos los destinos adaptados a esa base, y pasaron las cuatro suites HTTP SQL y `test:sql`. Los comandos canónicos de esta sección siguen destinados a una instalación futura con el nombre original.

## Comandos desde cero

PowerShell, ejemplo para SQLEXPRESS con autenticación Windows del operador. Cambiar el servidor por el autorizado. `-C` confía en certificado local de desarrollo; omitirlo con certificado verificable. `-b` y las comprobaciones de salida detienen el recorrido ante errores.

```powershell
Set-Location C:\TossiMotors
$sqlServer = '.\SQLEXPRESS'
sqlcmd -S $sqlServer -E -C -b -l 10 -d master -Q "IF DB_ID(N'TossiMotors') IS NOT NULL THROW 51010, 'TossiMotors ya existe. Conservarla.', 1;"
if ($LASTEXITCODE -ne 0) { throw 'Destino existente o conexión fallida; no continuar' }

sqlcmd -S $sqlServer -E -C -b -f 65001 -i database/001-create-database.sql
if ($LASTEXITCODE -ne 0) { throw 'Falló 001; no continuar' }
sqlcmd -S $sqlServer -E -C -b -f 65001 -i database/002-schema.sql
if ($LASTEXITCODE -ne 0) { throw 'Falló 002; no continuar' }
sqlcmd -S $sqlServer -E -C -b -f 65001 -i database/003-seed.sql
if ($LASTEXITCODE -ne 0) { throw 'Falló 003; no continuar' }
```

En SSMS: conectar al destino autorizado, ejecutar primero el preflight y después abrir/ejecutar 001, 002, 003. Detenerse ante errores. Si falla a mitad del recorrido, inspeccionar el estado antes de continuar; no borrar ni repetir automáticamente.

| Orden | Archivo | Resultado y protección |
|---|---|---|
| 1 | [001-create-database.sql](../database/001-create-database.sql) | Crea TossiMotors con collation Latin1_General_100_CI_AS si no existe. Conserva una existente; el preflight del manual impide llegar a ese caso. |
| 2 | [002-schema.sql](../database/002-schema.sql) | Crea Users, Categories, Vehicles, VehicleImages, Queries, BusinessInfo, PasswordResetTokens en transacción. Rechaza esquema existente por Users; conflictos con otras tablas revierten el lote. |
| 3 | [003-seed.sql](../database/003-seed.sql) | Carga 4 categorías, 20 vehículos, 20 imágenes y 1 institucional. Rechaza catálogo/institucional existente; verifica cantidad e imagen. No crea usuarios. |

## Verificar sin escribir

```powershell
npm run db:check
sqlcmd -S '.\SQLEXPRESS' -E -C -b -d TossiMotors -Q "SELECT COUNT(*) AS vehicleCount FROM dbo.Vehicles; SELECT COUNT(*) AS imageCount FROM dbo.VehicleImages; SELECT COUNT(*) AS categoryCount FROM dbo.Categories; SELECT COUNT(*) AS businessInfoCount FROM dbo.BusinessInfo;"
```

[demo-verification.sql](../database/demo-verification.sql) contiene SELECT S1–S8 antes/después. No instala nada. Completar sus parámetros locales de ID con valores retornados por la API; elegir la base correcta. S8 debe mostrar al menos 20 vehículos y cero vehículos sin imagen/principal/categoría o consultas con referencia rota.

Lectura de la base original: 20 vehículos de precarga, 20 imágenes, 4 categorías y 1 institucional; 69 columnas equivalentes a siete modelos; cuatro FK correctas y 34 CHECK habilitados/confiables. Cero inconsistencias de relaciones. La instalación separada se comprobó además en `TossiMotors_tpo_test` con la precarga protegida y `test:sql`.

## Bases para integración

Las pruebas de escritura requieren una base separada **ya autorizada**. El nombre es una guarda técnica, no autorización. No reutilizar TossiMotors ni borrar sus datos. Los runners exigen nombres `TossiMotors_*test`, sólo letras/números/guion bajo; test:sql exige nombre explícito como argumento.

| Comando | Requisito | Conexión |
|---|---|---|
| `npm run test:auth:sql` | Esquema, Users vacío. | DB_* del proceso, Sequelize/tedious. |
| `npm run test:categories:sql` | Esquema; crea/limpia filas propias. | DB_* del proceso, Sequelize/tedious. |
| `npm run test:vehicles:sql` | Esquema; crea/limpia filas propias. | DB_* del proceso, Sequelize/tedious. |
| `npm run test:contact:sql` | Esquema, BusinessInfo vacío; sin seed. | DB_* del proceso, Sequelize/tedious. |
| `npm run test:sql -- '.\SQLEXPRESS' TossiMotors_test` | Esquema y al menos 20 precargas. | sqlcmd/Windows, argumentos de servidor/base. |

Para las cuatro suites HTTP puede usarse una base exclusiva sin seed, secuencialmente y respetando sus precondiciones. Nunca limpiar datos preexistentes para forzarlas. Los tests limpian sus filas; tras una interrupción se deben revisar sus registros temporales antes de repetir.

Los scripts de entrega fijan TossiMotors. Para la base de prueba autorizada se utilizaron copias locales ignoradas en `.tmp/sql-tpo-test/` con **todos** los destinos de 001/002/003 adaptados y revisados antes de ejecutar. Cambiar sólo `-d` es insuficiente. Las copias no forman parte de la entrega.

Los runners HTTP no cargan `.env` por sí solos; para la prueba local se usó `node -r dotenv/config scripts/test-<módulo>-sql.js` con `$env:DB_NAME = 'TossiMotors_tpo_test'`. No pegar contraseñas en comandos, Git o capturas. Sus flags RUN_SQL_* se activan desde los runners. `npm test` los omite por defecto.

constraints.sql revierte escrituras, pero puede avanzar IDENTITY y bloquear filas. Tiene guarda adicional de base dentro del mismo lote que las escrituras. No es una comprobación de sólo lectura.

## Problemas de conexión

- Verificar login SQL, permisos, host, puerto/instancia y certificado si db:check falla.
- Instancia nombrada: DB_HOST=localhost, DB_INSTANCE=SQLEXPRESS, DB_PORT vacío. Puerto fijo: DB_INSTANCE vacío y DB_PORT configurado.
- sqlcmd -E y el backend usan autenticaciones distintas. Si uno falla, no cambiar automáticamente la autenticación del servidor.
- No usar sync, DROP, TRUNCATE ni seed sobre datos existentes como reparación.
