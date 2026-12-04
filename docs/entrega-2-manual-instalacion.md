# Tossi Motors — instalación y primera consulta en Windows

Este manual usa únicamente el paquete `TossiMotors-entrega-2`. Su estructura es `backend/` (Node/Express), `frontend/` (React/Vite), `database/` (SQL) y `docs/`. La primera entrega correspondió al backend; los archivos de aquella revisión se conservan en el repositorio histórico y no se toman como evidencia de instalación de esta copia.

## 1. Requisitos

- Windows con SQL Server Express o Developer y acceso a una instancia; SSMS o `sqlcmd` para ejecutar SQL con una cuenta instaladora autorizada.
- Node.js 24 (o versión compatible con `frontend/package.json`) y npm. Comprobar `node --version` y `npm.cmd --version`.
- Login de **autenticación SQL Server** con permisos de lectura y escritura sobre la base de la aplicación. La sesión Windows usada por SSMS/sqlcmd no sustituye `DB_USER` y `DB_PASSWORD`.
- Para demostrar recuperación de contraseña: servidor SMTP y casilla de prueba a la que se pueda acceder. Sin ambos, el resto de la app funciona, pero la recepción no queda demostrada.

Si recibiste el ZIP, descomprimilo en una carpeta elegida por vos. Los comandos siguientes usan `C:\TossiMotors-entrega-2` como ejemplo. Si recibiste acceso al repositorio de GitHub, seguí primero [Instalar desde GitHub](entrega-github.md): allí el backend está en la raíz del repositorio. No copies `.env` de otra computadora ni compartas contraseñas o tokens.

## 2. Instalar dependencias

```powershell
Set-Location C:\TossiMotors-entrega-2\backend
npm.cmd ci
if ($LASTEXITCODE -ne 0) { throw 'Falló npm ci del backend' }
Set-Location ..\frontend
npm.cmd ci
if ($LASTEXITCODE -ne 0) { throw 'Falló npm ci del frontend' }
Set-Location ..
```

Los dos `package-lock.json` fijan dependencias. No hace falta instalar paquetes globales de Node.

## 3. Crear la base sólo si es nueva

Los scripts `database/001-create-database.sql`, `002-schema.sql` y `003-seed.sql` tienen `USE [TossiMotors]` y destino literal `TossiMotors`. Seleccionar otra base con `-d` o en SSMS **no** cambia ese destino. Si `TossiMotors` ya existe, **conservala**: no ejecutes 001/002/003 ni la precarga sobre ella. Para otro nombre, prepará y revisá copias de los tres scripts con todos los destinos adaptados antes de ejecutar.

En una instalación nueva con instancia `SQLEXPRESS`, desde la **raíz del paquete**:

```powershell
Set-Location C:\TossiMotors-entrega-2
$sqlServer = '.\SQLEXPRESS'
sqlcmd -S $sqlServer -E -C -b -l 10 -d master -Q "IF DB_ID(N'TossiMotors') IS NOT NULL THROW 51010, 'TossiMotors ya existe. Conservarla.', 1;"
if ($LASTEXITCODE -ne 0) { throw 'La base ya existe o falló la conexión. Detenerse.' }
sqlcmd -S $sqlServer -E -C -b -f 65001 -i database/001-create-database.sql
if ($LASTEXITCODE -ne 0) { throw 'Falló 001' }
sqlcmd -S $sqlServer -E -C -b -f 65001 -i database/002-schema.sql
if ($LASTEXITCODE -ne 0) { throw 'Falló 002' }
sqlcmd -S $sqlServer -E -C -b -f 65001 -i database/003-seed.sql
if ($LASTEXITCODE -ne 0) { throw 'Falló 003' }
sqlcmd -S $sqlServer -E -C -b -d TossiMotors -Q "SELECT DB_NAME() AS base; SELECT COUNT(*) AS vehiculos FROM dbo.Vehicles; SELECT COUNT(*) AS imagenes FROM dbo.VehicleImages;"
```

Esperado: base `TossiMotors`, 20 vehículos y 20 imágenes. `-C` confía en el certificado local de desarrollo; para un servidor con certificado válido, usá la configuración de seguridad correspondiente. En SSMS se puede ejecutar el mismo preflight y luego 001→002→003, deteniéndose ante cualquier error. El backend no crea tablas automáticamente.

## 4. Configurar el backend y el correo

```powershell
Set-Location C:\TossiMotors-entrega-2\backend
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

Editá **sólo tu `.env` local**. Poné `DB_NAME=TossiMotors` (o el nombre de la base existente), `DB_HOST`, `DB_USER`, `DB_PASSWORD` y el `JWT_SECRET` generado. Para puerto fijo usá `DB_PORT` y dejá `DB_INSTANCE=`; para instancia nombrada poné `DB_INSTANCE=SQLEXPRESS` y `DB_PORT=`. En desarrollo local con certificado autofirmado puede requerirse `DB_TRUST_SERVER_CERTIFICATE=true`; mantené `DB_ENCRYPT=true`. El login SQL debe existir y tener acceso a la base elegida. `.env.example` explica todas las variables.

Si el equipo tiene SMTP, completá `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_FROM` y, si el servidor pide autenticación, `SMTP_USER` y `SMTP_PASSWORD`. Verificá recepción desde `/recuperar` y usá el token en `/restablecer`; un 202 por sí solo no prueba el envío. No pegues tokens en capturas ni documentos.

`frontend/.env.example` contiene sólo valores públicos. El servidor de Vite envía `/api` al backend en `http://127.0.0.1:3000`; si cambiás el puerto, ajustá `API_PROXY_TARGET` en un `.env` local de `frontend/`.

## 5. Levantar los dos proyectos

Terminal 1, desde el backend:

```powershell
Set-Location C:\TossiMotors-entrega-2\backend
npm.cmd run db:check
if ($LASTEXITCODE -ne 0) { throw 'Revisar la conexión SQL y .env' }
npm.cmd run dev
```

Terminal 2, desde el frontend:

```powershell
Set-Location C:\TossiMotors-entrega-2\frontend
npm.cmd run dev
```

Abrí `http://127.0.0.1:5173`. `http://127.0.0.1:3000/api/health` debe responder `data.status=ok`. Mantené ambas terminales abiertas durante la demostración.

## 6. Primer administrador y primera consulta

En una base **sin usuarios**, abrí directamente `http://127.0.0.1:5173/registro` y completá tus propios datos. Después, ingresá en `/ingresar` con ese correo y contraseña. El registro inicial no se anuncia en el login habitual. Si la base **ya tiene usuarios**, ingresá con un ADMIN existente; sólo un ADMIN autenticado puede crear más cuentas desde **Alta de administrador**. No hay usuario ni clave predeterminados en el paquete.

Para comprobar la primera consulta:

1. En otra pestaña abrí **Contacto** o la ficha de una unidad. Escribí una consulta de prueba con asunto reconocible; pulsá **Enviar consulta** una sola vez y anotá el número `#ID` que aparece.
2. En la pestaña ADMIN abrí **Bandeja de consultas**. Encontrá el mismo `#ID` y verificá estado **Pendiente**. Abrir el detalle no cambia el estado.
3. En SSMS seleccioná la base correcta y ejecutá `SELECT DB_NAME();` antes de buscar. Después ejecutá `SELECT id, subject, status, vehicleId FROM dbo.Queries WHERE id = <ID>;` reemplazando `<ID>` por el número real, sin los signos `< >`. Debe aparecer el mismo asunto con `PENDING`. `database/demo-verification.sql` ofrece S5 y S8 para la defensa.

La precarga incluye URL HTTPS de fotografías ilustrativas del modelo, versión y año de cada publicación. `frontend/public/cars/` conserva una copia local para mostrar el catálogo sin red durante la exposición; `frontend/src/lib/car-photo-manifest.json` documenta la fuente y, cuando corresponde, la licencia, y la web muestra esos créditos. Los seis 0 km tienen fotos de salón o publicidad. No son fotografías de la unidad exacta. Los precios ficticios de esta simulación se muestran en pesos argentinos.

## 7. Verificación y ayuda

Desde `backend/`: `npm.cmd run check` y `npm.cmd test`. Desde `frontend/`: `npm.cmd test` y `npm.cmd run build`. Las suites SQL escriben en una base de ensayo separada y no se deben ejecutar sobre una base poblada de demostración. Si falla el arranque, comprobá primero el nombre de base efectivo, el login SQL, el puerto/instancia y el certificado. No repitas los scripts de instalación para reparar una conexión.

El ensayo completo de una persona distinta, en su propio equipo y con su casilla, queda pendiente hasta que comunique el ID de su primera consulta y el resultado. El envío por correo del paquete lo realiza el equipo tras revisar su contenido.
