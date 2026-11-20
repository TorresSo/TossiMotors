# Continuar en otra computadora

Actualizado: 20/11/2026. Backend en la raíz; React/Vite en frontend; SQL Server en database. Leer este archivo primero al retomar.

## Estado del trabajo

- Etapas 01–10 trabajadas. La documentación de cada etapa distingue pruebas reales, dobles y comprobaciones pendientes. [Etapa 07](frontend-stage-07.md): bandeja e institucional verificadas con HTTP/SQL S5/S6. [Etapa 08](frontend-stage-08.md): cinco láminas y experiencia móvil revisadas. [Etapa 09](frontend-stage-09.md): revisión integral actual, suites SQL, dos sesiones, S5 con reinicio y S8. [Etapa 10](frontend-stage-10.md): paquete docente local probado desde copia extraída. Etapa 11 aún no iniciada.
- Backend: última ejecución completa aprobó 320 pruebas, 9 integraciones opcionales omitidas. Las etapas 07–10 no modificaron el código del backend.
- Actualización visual: las veinte unidades de muestra tienen fotografías ilustrativas de su modelo con copia local y créditos; los precios ficticios se muestran en pesos argentinos y el kilometraje aparece en las tarjetas de usados. Las fotos exactas de cada unidad siguen pendientes si el equipo quiere sustituir las ilustrativas.
- Pendientes: SMTP/recepción real, E23 con SQL sobre una base nueva sin precarga y resultado del ensayo del compañero. La etapa 10 preparó el ZIP; el usuario indicó que lo compartirá.
- Los IDs históricos de docs son de la PC anterior: vehículo 39 y categoría 23 eliminados; consulta 6 conservada sin vehículo. En esta laptop los IDs temporales de etapa 07 fueron consulta 3/4, categoría 6 y vehículo 22, todos limpiados. Una instalación desde seed tendrá IDs/datos distintos.

## Qué viaja y qué no

Se versionan código, lockfiles, documentación, tests, Postman sin secretos, esquema y seed sintético (20 unidades). GitHub NO aloja una instancia SQL Server ni sincroniza automáticamente la base de esta PC. No se suben .env, node_modules, .tmp, backups ni registros de usuarios/consultas. La base de la laptop se crea con los scripts y se registra allí un nuevo primer administrador.

Si necesitás exactamente la base actual, trasladá un backup SQL por un medio privado separado de GitHub y restauralo con SSMS sobre una base nueva; ese archivo puede contener datos personales y hashes. No es necesario para continuar con el código. No reemplaces una base existente para probar.

## Preparar la laptop (Windows)

Instalá Git, Node 24.19.0 o una versión compatible con frontend/package.json, SQL Server Developer/Express y SSMS. Cloná la URL del repositorio que se indique al publicar y abrí la carpeta completa en Codex.

```powershell
cd C:\TossiMotors
npm ci
npm --prefix frontend ci
Copy-Item .env.example .env
```

Copiá la plantilla sólo en una copia nueva sin .env. Completá credenciales localmente: no se heredan de GitHub. Configurá DB_HOST y DB_PORT o DB_INSTANCE (para SQLEXPRESS, DB_INSTANCE=SQLEXPRESS y DB_PORT vacío), login SQL y contraseña, TLS local y JWT_SECRET aleatorio. No uses la cuenta de ensayo de otra persona. Seguí docs/database-installation.md.

Para una base nueva llamada TossiMotors_tpo_test, prepará COPIAS locales de los scripts: los originales contienen USE TossiMotors. No ejecutar originales suponiendo que seleccionar otra base en SSMS cambia ese destino.

```powershell
New-Item -ItemType Directory -Force .tmp\laptop-sql | Out-Null
foreach ($name in @('001-create-database.sql','002-schema.sql','003-seed.sql')) {
    $sql = Get-Content -Raw -LiteralPath (Join-Path 'database' $name)
    $sql.Replace('TossiMotors','TossiMotors_tpo_test') | Set-Content -Encoding utf8 -LiteralPath (Join-Path '.tmp\laptop-sql' $name)
}
```

En SSMS, conectate con una cuenta autorizada y ejecutá las tres copias en orden 001 → 002 → 003, sobre la instalación NUEVA. No vacíes tablas ni ejecutes seed sobre una base poblada. Verificá `SELECT DB_NAME()` y `SELECT COUNT(*) FROM dbo.Vehicles`: destino TossiMotors_tpo_test y 20 unidades. Asigná al login SQL de la aplicación acceso a la base según el manual. Configurá DB_NAME=TossiMotors_tpo_test en .env.

Generá JWT_SECRET localmente y copialo a .env, sin compartirlo:

```powershell
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
npm run db:check
```

Frontend usa /api con proxy a http://127.0.0.1:3000. frontend/.env.example documenta las opciones públicas; no necesita secretos.

## Iniciar y verificar

Terminal 1:

```powershell
cd C:\TossiMotors
$env:DB_NAME = 'TossiMotors_tpo_test'
npm run dev
```

Terminal 2:

```powershell
cd C:\TossiMotors\frontend
npm run dev
```

Abrí http://127.0.0.1:5173. En la base recién creada sin usuarios: Ingresar → Registrar primer administrador. Guardá la contraseña localmente. Las altas posteriores van por el panel. Sin SMTP, recuperación no entrega correo.

```powershell
# Desde la raíz
npm test
npm run check
npm --prefix frontend test
npm --prefix frontend run build
```

## Mensaje para retomar en Codex

> Leé AGENTS.md, docs/continuar-en-laptop.md, docs/frontend-stage-09.md, docs/frontend-stage-10.md y docs/prompts-entrega-2.md. El ZIP de la etapa 10 está en outputs fuera del repositorio y el usuario lo compartirá con su compañero. Verificá la base efectiva antes de escribir. Conservá las etapas 01–10 y no des por probados SMTP, instalación SQL nueva ni el ensayo del compañero. Si el usuario pide avanzar, seguí únicamente la etapa 11.

## Guardar avances entre computadoras

Antes de empezar en cada PC: `git pull --ff-only`. Al terminar: revisar `git status`, `git add .`, `git commit -m "Descripción del avance"`, `git push`. No trabajar simultáneamente sobre copias desactualizadas. .env y datos SQL siguen siendo locales.
