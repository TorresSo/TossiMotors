# Revisión integral de Tossi Motors — 24/09/2026

## 1. Resumen ejecutivo

H01 y las treinta operaciones E01–E30 del contrato están implementadas. Se completó el CRUD obligatorio de categorías, se corrigió un 500 ante URLs mal codificadas, se validó la entrada de health y se completaron Postman, environment y SELECT de demostración. No se rehicieron los módulos existentes ni se cambió el esquema. No se detectaron vulnerabilidades críticas o altas en los controles revisados; npm audit informó cero vulnerabilidades.

**La entrega todavía requiere resolver la conexión de la API y ensayarla con SQL real.** La instancia local SQLEXPRESS funciona mediante sqlcmd/Windows, pero tiene IsIntegratedSecurityOnly=1. Sequelize está configurado para usuario/contraseña SQL y faltan DB_HOST, DB_NAME, DB_USER y DB_PASSWORD; tampoco hay `.env`. No se cambió autenticación del servidor ni se crearon credenciales. La evidencia SQL de esta revisión no equivale al recorrido HTTP → Sequelize → tedious → SQL Server.

## 2–3. Pruebas antes y después

| Ejecución | Aprobadas | Omitidas | Total | Suites aprobadas / omitidas / total |
|---|---:|---:|---:|---|
| Inicial, antes de editar | 240 | 7 | 247 | 11 / 3 / 14 |
| Final | 288 | 9 | 297 | 15 / 4 / 19 |

Salida exacta de `npm test` final:

```text
Test Suites: 4 skipped, 15 passed, 15 of 19 total
Tests:       9 skipped, 288 passed, 297 total
Snapshots:   0 total
Time:        7.045 s, estimated 10 s
Ran all test suites.
```

Código de salida 0; ningún fallo inicial ni final. Se agregaron 48 pruebas ejecutadas y 2 pruebas optativas SQL. Se ejecutaron pruebas específicas después de las correcciones; `npm run check` terminó con `Sintaxis JavaScript correcta.` y código 0. Una reproducción fuera de la suite inicial confirmó 500 para `/api/vehicles/%E0%A4%A`; la regresión agregada ahora exige 400.

## 4. Hallazgos bloqueantes

| ID | Evidencia y causa raíz | Impacto | Resultado |
|---|---|---|---|
| B01 | E08–E12 estaban documentados pero ausentes en routes/api.js y no existían capas de categorías. | No se podía demostrar CRUD de categorías ni crear la categoría temporal por HTTP. | Corregido con seis archivos por capas, container/router y pruebas. [Rutas](src/routes/category-routes.js), líneas 11–15. |
| B02 | La colección sólo incluía preparación y fases 8/9; faltaba el environment exportable. | No permitía demostrar todos los endpoints con JWT/IDs automáticos. | Corregido: 52 solicitudes, 31 operaciones distintas y environment sin secretos. |
| B03 | [Conexión](src/database/connection.js), líneas 8–9; `db:check` rechaza configuración ausente. SQL devuelve windowsOnly=1. | El backend no puede arrancar conectado a esta instancia con su configuración actual. | Pendiente externo: instancia/cuenta compatible o decisión explícita sobre autenticación. No es seguro resolverlo inventando credenciales o cambiando silenciosamente el servidor. |

## 5. Hallazgos importantes

| ID | Evidencia | Corrección / estado |
|---|---|---|
| I01 | demo-verification.sql sólo cubría Queries y BusinessInfo. | Incorporados S1–S8: usuarios/perfil, categorías, vehículos/categoría, imágenes, flags, recuperación sin secretos e integridad/precarga. Ejecutado en SQL Server. |
| I02 | Express produce URIError con status=400, pero el middleware lo convertía en INTERNAL_ERROR 500. | [error-handler.js](src/middlewares/error-handler.js), línea 8, devuelve 400 INVALID_URL con mensaje fijo. Prueba HTTP reproducible. |
| I03 | H01 declaraba no admitir entradas, pero ignoraba body/query. | [health-routes.js](src/routes/health-routes.js), línea 4, valida antes del controller; 422 por campos/parámetros adicionales. |
| I04 | La protección de todas las operaciones no tenía una comprobación uniforme. | Matriz de 21 rutas ADMIN: 401 sin token, token inválido/revocado y 403 para rol controlado no ADMIN. |
| I05 | C:\TossiMotors carece de `.git`; no puede determinarse qué estaba versionado o modificado previamente. | Informado; copia local anterior a las ediciones para comparación, sin inicializar repositorio ni reconstruir historial. |

Clasificación de seguridad específica: I02/I03 corresponden a EXPRESS-INPUT-001 y EXPRESS-ERROR-001, severidad baja en este contexto local. No daban acceso a datos privados ni exponían stack/SQL; sí incumplían el contrato y podían falsear la demostración. Evidencia, ubicaciones, impacto y correcciones están arriba; no se eleva su severidad sin una explotación demostrada.

## 6. Mejoras opcionales no realizadas

- Unificar 400/422 en una futura revisión de contrato. En esta entrega se respetan los códigos aprobados.
- Mejorar diagnóstico interno de fallos con registros estructurados y redacción de datos; el middleware actual prioriza respuestas genéricas.
- Adaptar límites por proceso y configuración de proxy sólo cuando exista una topología de despliegue concreta. El alcance actual es local, sin frontend ni deploy.
- Corregir UML externos y definir moneda comercial, pendientes ya documentados; no afectan el almacenamiento decimal probado.

## 7. Correcciones implementadas

- Category: listas pública/ADMIN, alta, PATCH y borrado; validación estricta, proyección explícita, trim del nombre y unicidad CI en SQL, defaults, 404/409 y protección ADMIN. Una categoría ocupada conserva sus vehículos; FK NO ACTION cubre carreras. Transacciones para mutaciones; desactivar oculta publicaciones sin cambiar Vehicle.active.
- Health: validación previa al controller. Errores: codificación inválida de parámetros produce 400 seguro.
- Postman: recorrido ordenado, casos positivos/negativos, captura consistente en environment, registros temporales y detención ante HTTP inesperado. Operaciones iniciales/adicionales y recuperación condicionadas a flags deshabilitados por defecto.
- SQL de demostración ampliado; documentación de estado y trazabilidad actualizada con límites reales de ejecución.
- Pruebas de categorías, permisos y colección; integración SQL de categorías preparada sin crear/borrar bases ni usar sync.

## 8. Archivos creados o modificados

**Creados (15):**

- `src/controllers/category-controller.js`
- `src/repositories/category-repository.js`
- `src/routes/category-routes.js`
- `src/serializers/category.js`
- `src/services/category-service.js`
- `src/validators/categories.js`
- `tests/helpers/category-fixture.js`
- `tests/categories.test.js`
- `tests/category-repository.test.js`
- `tests/categories-sql.integration.test.js`
- `tests/access-control.test.js`
- `tests/postman.test.js`
- `scripts/test-categories-sql.js`
- `postman/TossiMotors.local.postman_environment.json`
- `security_best_practices_report.md`

**Modificados (12):**

- `src/container.js`
- `src/routes/api.js`
- `src/routes/health-routes.js`
- `src/middlewares/error-handler.js`
- `tests/health.test.js`
- `package.json`
- `postman/TossiMotors.postman_collection.json`
- `database/demo-verification.sql`
- `docs/api-contract.md`
- `docs/data-model.md`
- `docs/traceability.md`
- `docs/first-delivery-checklist.md`

La carpeta ignorada `.tmp/` contiene copia inicial, resultados SQL y auxiliares de verificación; no es parte de la entrega. No se cambió package-lock.json ni se agregaron dependencias.

## 9–10. Endpoints confirmados y tabla de acceso

Prefijo de todas las rutas: `/api`. La cobertura de la colección se contrasta automáticamente contra los routers: 31 operaciones distintas. Las filas siguientes agrupan métodos con idéntico acceso; no hay rutas adicionales duplicadas para coincidir con el listado orientativo.

| Código | Método y ruta | Acceso |
|---|---|---|
| H01 | GET /health | Público |
| E01 | POST /auth/register | Público, sólo sin usuarios; luego 409 |
| E02 | POST /auth/login | Público |
| E03 | POST /auth/logout | ADMIN |
| E04 | POST /auth/forgot-password | Público |
| E05 | POST /auth/reset-password | Público, token de recuperación válido |
| E06 / E07 | GET / PATCH /users/me | ADMIN |
| E30 | POST /admin/users | ADMIN |
| E08 | GET /categories | Público, sólo activas |
| E09 / E10 | GET / POST /admin/categories | ADMIN |
| E11 / E12 | PATCH / DELETE /admin/categories/:id | ADMIN |
| E13 / E14 | GET /vehicles y GET /vehicles/:id | Público; autenticación opcional, vista ampliada sólo con ADMIN |
| E15 / E16 | GET /admin/vehicles y GET /admin/vehicles/:id | ADMIN |
| E17 | POST /vehicles | ADMIN |
| E18 / E21 | PATCH / DELETE /vehicles/:id | ADMIN |
| E19 | PATCH /vehicles/:id/active | ADMIN |
| E20 | PATCH /vehicles/:id/availability | ADMIN |
| E22 | GET /business | Público |
| E23 / E24 | POST / PATCH /admin/business | ADMIN |
| E25 | POST /queries | Público |
| E26 | GET /queries | ADMIN |
| E27 / E29 | GET / DELETE /queries/:id | ADMIN |
| E28 | PATCH /queries/:id/status | ADMIN |

**Autenticado sin ADMIN:** no habilita ninguna operación privada; todas exigen ADMIN. En catálogo opcional un rol controlado diferente conserva visibilidad pública. El modelo SQL sólo admite ADMIN; los 403 se prueban con identidad controlada sin ampliar el modelo. Token enviado pero inválido en catálogo devuelve 401.

Diferencias deliberadas con el listado orientativo: categorías se gestionan bajo `/admin/categories`; institucional usa `/business` y `/admin/business`, con POST/PATCH separado, sin PUT/upsert. El nombre de vehículo es derivado de brand/model/version, no un campo editable. Se conservan PATCH y los errores 422 de módulos anteriores; Queries/BusinessInfo validan con 400. Forgot responde 202 y logout/borrados 204. VehicleImages se administra con Vehicle, sin rutas individuales.

## 11. SQL y Sequelize

No se detectaron inconsistencias que exigieran modificar DDL, modelos o asociaciones. Se ejecutó `npm run test:sql -- '.\SQLEXPRESS'`, código 0, con los siguientes resultados:

```text
PASS: precarga, 12 rechazos de restricciones, cascadas, SET NULL, estados, decimal y rollback.
PASS: 69 columnas de 7 modelos coinciden con SQL Server (tipo, tamaño, precisión, nulabilidad e identidad).
```

La inspección contrastó tablas, columnas, tipos, PK/FK, defaults, CHECK/UNIQUE, nullabilidad, timestamps y acciones ON DELETE/UPDATE. Existe una única conexión compartida en producción. Cinco SELECT generados por CategoryRepository se ejecutaron con sqlcmd. La comprobación estática de dependencias recorrió 64 archivos de src sin ciclos CommonJS locales. Controllers traducen HTTP; services no usan req/res; consultas quedan en repositories; modelos y asociaciones comparten conexión. No se hizo refactorización masiva.

Conteos leídos en la base: **20 vehículos y 20 precargas reconocibles, 4 categorías, 20 imágenes, 1 BusinessInfo**. La precarga usa URLs sintéticas; no se verificó contenido remoto. Categoría no borra vehículos en cascada; Vehicle borra imágenes y deja Query.vehicleId=NULL. Singleton institucional id=1 y recuperación pendiente única conservan sus restricciones. La garantía de imagen mínima corresponde a aplicación/transacción, no a una FK inversa.

## 12. Controles de seguridad verificados

Revisión guiada por la skill security-best-practices, referencia JavaScript/Express. Se priorizaron fallos reproducibles y el contrato vigente.

| Control | Evidencia / resultado |
|---|---|
| Helmet y CORS | Helmet activo; X-Powered-By deshabilitado; nosniff/CSP/frameguard comprobados. No hay CORS permisivo; no se requiere frontend. trust proxy=false. |
| Entradas y mass assignment | Listas permitidas antes de controller; rechazo de campos reservados, tipos, arrays, IDs y parámetros duplicados/desconocidos. Orden por lista blanca. |
| Inyección | ORM para valores; CHARINDEX literal para búsqueda; sp_getapplock con replacements. Sin entrada HTTP ejecutada como comando/SQL interpolado. |
| Auth y autorización | Primer ADMIN serializado; altas siguientes sólo E30 ADMIN; email normalizado y UNIQUE. 21 rutas protegidas verificadas. |
| Contraseñas | bcrypt real, coste 12 de producción; 12 caracteres mínimos y máximo 72 bytes UTF-8, sin truncamiento. Login incorrecto genérico y comparación dummy en cuenta ausente. |
| JWT | Secreto externo sin fallback; HS256, emisor/audiencia, expiración 3600 s, estado/existencia de usuario y tokenVersion. Logout incrementa versión realmente en la estrategia implementada. |
| Recuperación | Mensaje genérico, SHA-256 del token aleatorio de 32 bytes, 20 minutos, consumo único, revocación/actualización coordinadas. Sin token en responses/logs. Envío sustituido en pruebas. |
| Rate limiting | Registro/alta, login, forgot/reset y perfil limitados por IP/proceso; 429/Retry-After. No se desactivaron límites para ejecutar pruebas. |
| Errores y secretos | Formato uniforme con requestId; 400/401/403/404/409/422/500/503 probados; 413/415 para entrada. No se devuelve stack, SQL, hashes ni credenciales. Logger SMTP sólo emite un código fijo; logging SQL deshabilitado. |
| Transacciones | Vehicle+Images alta/edición y borrado; reset/perfil/email; Queries vinculadas y singleton; categorías con FK. Rollback de imágenes ya cubierto por suite lógica y casos SQL optativos. |
| Producción | Config rechaza DB sin TLS o certificado no confiable en production. No se expone inspector en scripts; host local por defecto. No hay envío de cookies de autenticación ni descarga de URLs de imágenes. |
| Dependencias | npm audit --json, código 0: info/low/moderate/high/critical = 0; total 0. Primer intento restringido falló por red; reintento autorizado consultó el registro. Sin actualizaciones forzadas. |
| Git/archivos | .env ausente; .gitignore excluye .env y node_modules, permite .env.example. Sin `.git` no puede certificarse el índice o historial. |

La genericidad del mensaje de recuperación está comprobada; uniformidad temporal del envío SMTP real no se midió. No se afirma seguridad absoluta ni recepción de correo a partir de un 202.

## 13. Postman

Colección completa y JSON válido; environment sin secretos reales. Carpetas por módulo, `{{baseUrl}}`, Bearer `{{token}}`, IDs capturados y ejemplos de error. Tests comprueban códigos y estructura, con aserciones de galería, precio, PENDING, paginación, revocación y SET NULL. No analiza JSON en 204. Health inicializa runId y limpia capturas anteriores; una falla HTTP detiene el recorrido.

Las 52 solicitudes incluyen todas las operaciones. El adaptador de tests ejecutó 47 en escenario ya inicializado y 49 en escenario con altas iniciales; las restantes se omiten explícitamente por flags. No se ejecutó la aplicación Postman ni se enviaron requests reales a SQL desde ella. Perfil e institucional reenvían teléfono leído por defecto; para evidenciar cambios visibles se edita ese valor localmente. La carpeta de recuperación es manual y no envía correo real por defecto.

## 14. demo-verification.sql

Ejecutado completo con sqlcmd y código 0. Sólo SELECT y DECLARE locales: sin escritura, borrado, desactivación de restricciones ni selección de hashes/tokens. IDs se toman de respuestas; NULL permite listar y el singleton id=1 es intencional. Para verificar eliminación hay que mantener un ID concreto. seededVehicleCount identifica la descripción sintética del seed; no es una nueva columna de procedencia.

## 15–16. Pruebas no ejecutadas y riesgos residuales

- **9 casos SQL HTTP omitidos:** 1 auth, 3 vehicles, 3 contact y 2 categories. Runners detenidos antes de conectar, código 1, por DB_NAME/credenciales ausentes. No se usó SQLite ni se sustituyó el driver para afirmar integración.
- **Arranque real de API:** db:check falla por configuración; además Windows exclusivo no admite la autenticación SQL usada actualmente. Es el bloqueo de exposición más urgente.
- **Postman real, SELECT antes/después de todas las escrituras y reinicio completo:** pendientes hasta resolver la conexión. La ejecución del SQL de lectura por sí sola no acredita esos recorridos.
- **Correo real:** excluido por esta solicitud; no se configuró ni envió. Recuperación se verificó con adaptador controlado. No presentar un 202 como prueba de entrega de correo.
- **Concurrencia/rollback del driver:** código y tests preparados; las comprobaciones lógicas y constraints SQL no reemplazan la ejecución de los 9 casos omitidos.
- **Historial Git:** no disponible. Hay que recuperar el checkout original para revisar cambios contra la rama y decidir qué versionar.

No quedan fallos conocidos de código dentro del alcance que esta revisión pueda corregir de forma segura sin resolver esos requisitos externos. Eso no equivale a declarar terminada la demostración real.

## 17. Antes del Prompt 11

Este informe conserva la evidencia de la revisión anterior. Para el estado actual seguir el [checklist de primera entrega](docs/first-delivery-checklist.md): la conexión ya funciona; falta una base separada autorizada para las integraciones de escritura, SMTP y el ensayo Postman. Atención: el DDL contiene USE TossiMotors; -d no cambia su destino. La preparación final quedó limitada a lecturas por instrucción del usuario.

## 18–19. Git y resumen del diff

`git status --short` terminó con código 128 y:

```text
fatal: not a git repository (or any of the parent directories): .git
```

`git diff` tampoco estuvo disponible. No hay diff contra HEAD ni forma de separar cambios anteriores usando Git. Contra una copia local tomada antes de editar: **15 archivos nuevos y 12 modificados**, enumerados arriba. El cambio funcional se concentra en categorías, validación de health y manejo de URIError; el resto es pruebas, Postman, SELECT y documentación. Los tres scripts de creación/seed, siete modelos, asociaciones, dependencias y lockfile se conservaron. No hubo commits, push, deploy, frontend, limpieza de datos existentes ni eliminación de bases. Las pruebas SQL existentes usan rollback y pueden avanzar identities.

## 20. Mensaje sugerido de commit

```text
fix: complete categories and validate first-delivery backend workflow
```
