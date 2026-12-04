# Instalar Tossi Motors desde GitHub

Repositorio privado: `TorresSo/TossiMotors`. El backend está en la **raíz**; el frontend en `frontend/`. La base SQL se crea con `database/001-create-database.sql`, `002-schema.sql` y `003-seed.sql`. La documentación de la entrega se encuentra en [el índice](entrega-2-indice.md).

## Requisitos

Windows con Git, Node.js 24 compatible con `frontend/package.json`, SQL Server Developer/Express, SSMS o `sqlcmd`, y un login de autenticación SQL Server con acceso a la base. El acceso a GitHub requiere aceptar la invitación al repositorio privado. No se distribuyen contraseñas, tokens, archivos `.env` ni `node_modules`.

## Clonar e instalar

```powershell
git clone https://github.com/TorresSo/TossiMotors.git
Set-Location TossiMotors
npm.cmd ci
if ($LASTEXITCODE -ne 0) { throw 'Falló la instalación del backend' }
npm.cmd --prefix frontend ci
if ($LASTEXITCODE -ne 0) { throw 'Falló la instalación del frontend' }
```

Si preferís usar el ZIP, seguí [el manual del paquete](entrega-2-manual-instalacion.md), donde el backend está en `backend/`.

## Crear una base nueva

Los tres scripts SQL incluyen `USE [TossiMotors]`. No los ejecutes contra una base existente: la precarga está diseñada para una instalación nueva. En SSMS, conectate con una cuenta que pueda crear la base y ejecutá en orden 001 → 002 → 003. También podés usar `sqlcmd`:

```powershell
sqlcmd -S '.\SQLEXPRESS' -E -C -b -l 10 -d master -Q "IF DB_ID(N'TossiMotors') IS NOT NULL THROW 51010, 'La base ya existe; conservala.', 1;"
if ($LASTEXITCODE -ne 0) { throw 'Revisá el destino SQL antes de continuar' }
sqlcmd -S '.\SQLEXPRESS' -E -C -b -f 65001 -i database/001-create-database.sql
if ($LASTEXITCODE -ne 0) { throw 'Falló 001' }
sqlcmd -S '.\SQLEXPRESS' -E -C -b -f 65001 -i database/002-schema.sql
if ($LASTEXITCODE -ne 0) { throw 'Falló 002' }
sqlcmd -S '.\SQLEXPRESS' -E -C -b -f 65001 -i database/003-seed.sql
if ($LASTEXITCODE -ne 0) { throw 'Falló 003' }
sqlcmd -S '.\SQLEXPRESS' -E -C -b -d TossiMotors -Q "SELECT DB_NAME() AS base; SELECT COUNT(*) AS vehiculos FROM dbo.Vehicles; SELECT COUNT(*) AS imagenes FROM dbo.VehicleImages;"
```

El resultado esperado es `TossiMotors`, 20 vehículos y 20 imágenes. El script de precarga incluye categorías, datos del comercio, precios y descripciones comerciales de muestra. Las fotografías locales están en `frontend/public/cars/`; [sus créditos](../frontend/src/lib/car-photo-manifest.json) documentan las fuentes. No hay cuentas ADMIN predeterminadas ni consultas precargadas. Para una base con otro nombre, prepará copias locales de los scripts con todos los destinos adaptados; seleccionar la base en SSMS no anula `USE`.

## Configurar conexiones

```powershell
Copy-Item .env.example .env
```

Editá `.env` localmente. Completá `DB_HOST`, `DB_NAME=TossiMotors`, `DB_USER`, `DB_PASSWORD` y `JWT_SECRET` (mínimo 32 bytes aleatorios). Para `SQLEXPRESS`, poné `DB_INSTANCE=SQLEXPRESS` y `DB_PORT=`. Si usás puerto fijo, dejá `DB_INSTANCE=` y configurá `DB_PORT`. En una instalación local con certificado autofirmado puede necesitarse `DB_TRUST_SERVER_CERTIFICATE=true`; conservá `DB_ENCRYPT=true`. Generá el secreto con `node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"` y pegalo sólo en `.env`. No publiques ese archivo.

La recuperación de contraseñas requiere SMTP y una casilla controlada. Completá las variables SMTP de `.env.example` sólo si están disponibles. Un HTTP 202 no prueba que llegó el correo.

## Arrancar

En dos terminales PowerShell separadas, reemplazá `C:\Ruta\TossiMotors` por la carpeta donde clonaste el repositorio:

```powershell
Set-Location C:\Ruta\TossiMotors
npm.cmd run db:check
npm.cmd run dev
```

```powershell
Set-Location C:\Ruta\TossiMotors\frontend
npm.cmd run dev
```

Abrí `http://127.0.0.1:5173/`. La API responde en `http://127.0.0.1:3000/api/health`; Vite envía `/api` al backend. Si el frontend usa otro destino, revisá `frontend/.env.example`.

En la instalación nueva, sin usuarios, abrí **una vez** `http://127.0.0.1:5173/registro` para crear el primer administrador. Después usá `/ingresar`. El acceso inicial no aparece como botón del login habitual. Cuando ya existe un usuario, el servidor cierra ese registro y las altas adicionales se hacen en el panel privado.

## Comprobación breve

1. Verificá `GET /api/business`: nombre y horarios del seed. Abrí Inicio y Contacto.
2. Buscá un vehículo del catálogo, abrí la ficha y enviá una consulta de prueba. Anotá su ID.
3. Entrá como ADMIN, encontrá ese ID en Consultas y comprobá el estado PENDING. En SSMS ejecutá primero `SELECT DB_NAME()` y luego `SELECT id, subject, status, vehicleId FROM dbo.Queries WHERE id = <ID>` reemplazando `<ID>` por el número real.
4. Si editás horarios en el panel, recargá Contacto y el pie: toman el nuevo valor desde la API.

Las verificaciones automatizadas son `npm.cmd test` y `npm.cmd run check` en la raíz, `npm.cmd --prefix frontend test` y `npm.cmd --prefix frontend run build`. Las suites SQL adicionales pueden escribir datos; usá una base separada y respetá sus precondiciones, según [el manual de base](database-installation.md). El repositorio no incluye el estado de la base local de otro equipo.
