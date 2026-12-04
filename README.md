# Tossi Motors — backend, frontend y SQL Server

Para instalar desde este repositorio en otra computadora, seguí [Instalar desde GitHub](docs/entrega-github.md). El backend está en esta raíz y el frontend en `frontend/`. El [índice de entrega](docs/entrega-2-indice.md) reúne la documentación solicitada.

Backend de una concesionaria: Node.js >=22, Express 5, JavaScript CommonJS, SQL Server, Sequelize 6 y tedious. Incluye autenticación, perfil, categorías, vehículos con galería por URL, información institucional y consultas. Expone 31 operaciones (H01 y E01–E30); incluye frontend React/Vite en `frontend/`.

El [checklist de entrega](docs/first-delivery-checklist.md) distingue lo comprobado y lo pendiente. La instalación SQL y las cuatro suites de integración pasaron sobre `TossiMotors_tpo_test`; la recepción SMTP y el recorrido manual de Postman todavía requieren ensayo.

## Continuar en otra computadora

Seguí [la guía de traslado y estado actual](docs/continuar-en-laptop.md). Etapas 01–10 trabajadas; la [etapa 10](docs/frontend-stage-10.md) registra el paquete docente local y sus límites de instalación. Los scripts de `database/` permiten crear una base nueva con precarga; GitHub no contiene las credenciales ni los datos locales de usuarios/consultas.

## 1. Requisitos

- Node.js >=22 y npm; revisión realizada con Node 24.19.0 y npm 11.17.0.
- SQL Server accesible y login SQL autorizado para la aplicación. La sesión Windows de SSMS/sqlcmd no reemplaza `DB_USER`/`DB_PASSWORD`.
- SSMS o sqlcmd para instalar con una cuenta autorizada para crear base/esquema.
- Postman para el recorrido manual; SMTP y casilla de pruebas para recuperación.

## 2. Instalar dependencias

```powershell
Set-Location C:\TossiMotors
node --version
npm.cmd --version
npm.cmd install
if ($LASTEXITCODE -ne 0) { throw 'Falló npm install' }
```

`package-lock.json` fija las versiones. En una copia nueva puede usarse `npm ci` para exigir ese lockfile. No entregar `node_modules`. Se verificó `npm install` sin dependencias previas, con lockfile sin cambios y pruebas sobre esa instalación.

## 3. Configurar el entorno

Crear la configuración sólo si no existe:

```powershell
if (-not (Test-Path -LiteralPath .env)) {
    Copy-Item -LiteralPath .env.example -Destination .env
}
```

Editar `.env` localmente según [.env.example](.env.example); no versionarlo. Las variables del proceso prevalecen sobre `.env`.

| Variables | Configuración |
|---|---|
| `NODE_ENV`, `HOST`, `PORT` | Desarrollo: `development`, `127.0.0.1`, `3000`. |
| `DB_HOST`, `DB_NAME` | Host sin nombre de instancia y base elegida; scripts: `TossiMotors`. |
| `DB_USER`, `DB_PASSWORD` | Login SQL existente y autorizado; sin credenciales predeterminadas. |
| `DB_PORT` / `DB_INSTANCE` | Puerto fijo (1433 por defecto) **o** instancia nombrada. Para SQLEXPRESS: `DB_INSTANCE=SQLEXPRESS`, `DB_PORT=`. |
| `DB_ENCRYPT`, `DB_TRUST_SERVER_CERTIFICATE` | `true` y `false` por defecto. Confiar en certificado autofirmado sólo en desarrollo local; producción exige certificado verificable y cifrado. |
| `JWT_SECRET` | Secreto aleatorio de al menos 32 bytes, obligatorio. |
| `JWT_ISSUER`, `JWT_AUDIENCE` | Usar los valores del ejemplo; deben coincidir en firma/verificación. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_FROM` | Transporte de recuperación. Puerto 587 por defecto; remitente con formato email; `SMTP_SECURE=true` indica TLS directo. |
| `SMTP_USER`, `SMTP_PASSWORD` | Ambos o ninguno, según transporte. |

Generar JWT_SECRET en la terminal local y copiarlo en `.env`:

```powershell
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

Sin SMTP_HOST la API arranca, pero no entrega recuperaciones. Un 202 no acredita recepción. JWT dura una hora, bcrypt usa coste 12 y recuperación vence en 20 minutos. Ver [autenticación](docs/authentication.md).

## 4. Instalar la base desde cero

Seguir [database-installation.md](docs/database-installation.md), con comprobación previa del destino y detención ante errores. Orden exacto:

1. `database/001-create-database.sql`: base.
2. `database/002-schema.sql`: siete tablas, restricciones e índices.
3. `database/003-seed.sql`: 4 categorías, 20 vehículos, 20 imágenes y un institucional.

**Si TossiMotors ya existe, no repetir este recorrido.** Conservarla y usar lecturas. `-d` no reemplaza los `USE [TossiMotors]` internos. No hay `sequelize.sync` ni alteración automática.

La precarga es ficticia y no crea usuarios. Incluye veinte fotografías ilustrativas del modelo, versión y año publicados, con fuentes en `frontend/src/lib/car-photo-manifest.json` y copia local en `frontend/public/cars/`. Los seis 0 km usan imágenes de salón o publicidad. Los precios de esta simulación se muestran en pesos argentinos. Las fotos no corresponden a la unidad exacta. E23 devuelve 409 cuando institucional ya existe.

## 5. Ejecutar

```powershell
npm.cmd run db:check
if ($LASTEXITCODE -ne 0) { throw 'Revisar configuración SQL' }
npm.cmd start
```

Alternativa de desarrollo: `npm run dev`. El servidor valida configuración y autentica SQL antes de escuchar. En otra terminal:

```powershell
Invoke-RestMethod http://127.0.0.1:3000/api/health
Invoke-RestMethod http://127.0.0.1:3000/api/categories
Invoke-RestMethod 'http://127.0.0.1:3000/api/vehicles?limit=100'
Invoke-RestMethod http://127.0.0.1:3000/api/business
```

Health: `data.status=ok`, `data.service=tossi-motors-api`. Mide vida HTTP, no consulta SQL. Detener con Ctrl+C.

## 6. Autenticación y Postman

Importar [colección](postman/TossiMotors.postman_collection.json) y [environment](postman/TossiMotors.local.postman_environment.json). Seleccionar el environment; `baseUrl` incluye `/api`. Completar adminEmail/adminPassword sólo localmente.

En una base nueva sin usuarios: ejecutar H01, habilitar runInitialRegistration=true y ejecutar E01. En una base con ADMIN: ejecutar E02 con sus credenciales existentes. Login guarda data.accessToken en token y las rutas privadas usan Bearer automáticamente. E30 crea administradores posteriores y exige ADMIN. Perfil: `GET/PATCH /api/users/me`.

La colección contiene ejemplos de las 31 operaciones y casos negativos. **El recorrido completo escribe datos:** usar sólo una base separada ya autorizada. Las suites automatizadas se ejecutaron sobre `TossiMotors_tpo_test`; el recorrido manual de Postman queda pendiente. Ver [endpoints](docs/api-endpoints.md) y [demostración](docs/first-delivery-checklist.md).

Recuperación y alta adicional están deshabilitadas por defecto. Vaciar contraseñas/JWT/tokens antes de exportar. Los dos JSON son los entregables canónicos; las copias YAML preexistentes no incluyen los nuevos ejemplos de respuesta.

## 7. Pruebas

```powershell
npm.cmd run check
npm.cmd test
```

Jest/Supertest comprueban HTTP, permisos, validación, negocio, JWT/bcrypt, SQL generado y un recorrido Postman mediante adaptador. Las cuatro suites SQL se omiten por defecto.

Sólo con bases separadas **ya autorizadas y configuradas**:

```powershell
# DB_* del proceso deben apuntar a la base exclusiva correspondiente.
npm.cmd run test:auth:sql
npm.cmd run test:categories:sql
npm.cmd run test:vehicles:sql
npm.cmd run test:contact:sql
# Escenario separado con esquema y 20 precargas, acceso Windows/sqlcmd:
npm.cmd run test:sql -- '.\SQLEXPRESS' TossiMotors_tpo_test
```

No ejecutar esos comandos si la base no está autorizada. Los runners no crean bases ni cargan `.env`; test:sql usa argumentos y los demás DB_* del proceso. En PowerShell, seleccionar la base con `$env:DB_NAME = 'TossiMotors_tpo_test'` y cargar el `.env` local con `node -r dotenv/config scripts/test-*-sql.js` según el runner. Auth necesita Users vacío; contact necesita BusinessInfo vacío. Para suites HTTP se usa esquema sin seed; test:sql sí necesita precargas y puede avanzar IDENTITY aunque revierta filas. Ver [requisitos SQL](docs/database-installation.md#bases-para-integración).

## 8. Entrega

- [Checklist](docs/first-delivery-checklist.md) y [trazabilidad](docs/traceability.md).
- [Endpoints](docs/api-endpoints.md) y [contrato](docs/api-contract.md).
- [Instalación SQL](docs/database-installation.md), [modelo](docs/data-model.md), [SELECT S1–S8](database/demo-verification.sql).
- [Arquitectura](docs/architecture-explanation.md), [adaptación de cátedra](docs/catedra-adaptation.md).
- `src/`, `scripts/`, `tests/`, `database/`, `package.json`, `package-lock.json`, `.env.example` y los dos JSON de `postman/`.

`.gitignore` excluye `.env`, dependencias, logs, temporales y metadatos locales de Postman. Esta carpeta no tiene `.git`: índice/historial no verificables hasta recuperar el checkout original. No se inicializó Git ni se hizo commit, push, deploy o cambio de frontend.
