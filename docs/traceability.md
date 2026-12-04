# Trazabilidad de Tossi Motors

## Entrega 2 · Etapa 03 (19/11/2026)

RF-08/10/11/29/30 y dependencia E04: formulario reutilizable Contacto/ficha, login, rutas ADMIN, listado/detalle y logout implementados. [Evidencia de etapa 03](frontend-stage-03.md): POST real 201 → consulta 5, vehicleId 17, PENDING en S5; anónimo 401; E04 202 sin SMTP, registro revocado y recepción pendiente. 25 pruebas frontend y build; 320 pruebas backend aprobadas, 9 SQL optativas omitidas. El usuario eligió realizar manualmente ADMIN real y navegador/dos ventanas/móvil; no se acreditan como completados. E01 frontend no fue necesario: ya existía 1 ADMIN. Contrato E25 ampliado con detalles seguros por campo, sin cambios de esquema.

## Entrega 2 · Etapa 02 (16/11/2026)

RF-01/02/03/04/05/06/25, E08/E13/E14/E22: Inicio, Nosotros, catálogo y ficha implementados. Datos públicos, filtros/paginación/orden del servidor y regreso por URL. Ver [evidencia única de etapa 02](frontend-stage-02.md): 15 pruebas frontend, build y 115 pruebas backend aprobadas; GET/SELECT reales coincidentes para Yaris id=17, categoría 16; vacío=0 y limpieza=21. Aceptación visual 1440×900 y 390×844 pendiente por permiso guardado que bloquea navegador. Moneda y fotos verificadas del stock pendientes. Sin cambios de API/esquema ni avance a etapa 03.

## Entrega 2 · Etapa 01 (16/11/2026)

RF-01 / E22: frontend React con lectura del nombre y horario de BusinessInfo. HTTP real a través de Vite y SELECT de SQL coincidentes; build, 5 pruebas del cliente y 30 pruebas relacionadas del backend aprobadas. Ver [evidencia, arranque y límites](frontend-stage-01.md). La comprobación visual y móvil queda pendiente por bloqueo de Computer Use; no se considera acreditada por el build. Sin cambios de API o esquema ni avance a etapa 02.

## Estado

Matriz del plan aprobado, U9, fases 8/9 y preparación final U10. H01 y E01–E30 están implementados. La conexión, el arranque, las lecturas y las cuatro suites HTTP de escritura pasaron sobre SQL real en `TossiMotors_tpo_test`, creada y autorizada después de la revisión inicial. Recepción SMTP y recorrido manual Postman siguen pendientes. Conserva IDs RF del Documento Tossi Motors.pdf; [source-map.md](source-map.md) identifica fuentes. Los RN del [plan](backend-plan.md) no sustituyen la numeración del PDF.

La evidencia de fases anteriores se conserva como historial. Sus afirmaciones de ausencia de .env, autenticación Windows exclusiva y comandos test:sql sin base explícita ya no describen el entorno vigente. Ver [preparación final](#evidencia-de-preparación-final--24092026) y [checklist actual](first-delivery-checklist.md).

Referencias: E01–E30 en [api-contract.md](api-contract.md); S1–S8 en [data-model.md](data-model.md); D0–D10 en [first-delivery-checklist.md](first-delivery-checklist.md).

## 1. Requisitos funcionales -> implementación prevista -> verificación

| Requisito | Definición normalizada | Endpoint | Tabla | Prueba | Demostración | SQL |
|---|---|---|---|---|---|---|
| RF-01 | Consultar información institucional públicamente. | E22 | BusinessInfo | T11 | D5 | S6 |
| RF-02 | Consultar datos de contacto públicamente. | E22 | BusinessInfo | T11 | D5 | S6 |
| RF-03 | Listar publicaciones visibles. | E13 | Vehicles, Categories, VehicleImages | T07, T09 | D3, D4 | S3, S4 |
| RF-04 | Consultar detalle visible, con nombre e imagen. | E14 | Vehicles, Categories, VehicleImages | T07, T09 | D3, D4 | S3, S4 |
| RF-05 | Buscar por texto en nombre derivado, marca/modelo/versión y descripción (ampliado por U9). | E13 con q | Vehicles | T07 | D3 | S3 |
| RF-06 | Filtrar por categoría. | E13 con categoryId | Vehicles, Categories | T07 | D3 | S3 |
| RF-08 | Enviar consulta general o vinculada a vehículo. | E25 | Queries | T12 | D6 | S5 |
| RF-09 | Registrar primero públicamente y altas posteriores por ADMIN. | E01, E30 | Users | T01 | D1 | S1 |
| RF-10 | Iniciar sesión y obtener JWT. | E02 | Users | T02 | D1, D9 | S1 sin cambios |
| RF-11 | Cerrar sesión e invalidar JWT previos. | E03 | Users | T04 | D9 | S1 |
| RF-12 | Solicitar y completar recuperación segura. | E04, E05 | Users, PasswordResetTokens | T05 | D9 | S1, S7 |
| RF-13 | Consultar perfil propio. | E06 | Users | T03 | D1 | S1 |
| RF-14 | Modificar datos propios, sin correos duplicados. | E07 | Users, PasswordResetTokens cuando cambia email | T03 | D1 | S1, S7 |
| RF-15 | Crear información institucional inexistente. | E23 | BusinessInfo | T11 | D5 | S6 |
| RF-16 | Modificar información institucional. | E24 | BusinessInfo | T11 | D5 | S6 |
| RF-17 | Listar/ver administrativamente publicaciones, incluidas inactivas. | E15, E16 | Vehicles, Categories, VehicleImages | T07, T09 | D3, D4 | S3, S4 |
| RF-18 | Crear vehículo con categoría válida e imagen. | E17 | Vehicles, VehicleImages | T08 | D3 | S3, S4 |
| RF-19 | Modificar vehículo y reemplazar galería con principal (U9). | E18 | Vehicles, VehicleImages | T08 | D3 | S3, S4 |
| RF-20 | Eliminar vehículo respetando relaciones. | E21 | Vehicles, VehicleImages, Queries | T10 | D8 | S3, S4, S5 |
| RF-21 | Activar/desactivar publicación. | E19 | Vehicles | T09 | D4 | S3 |
| RF-22 | Cambiar disponibilidad independientemente de activación. | E20 | Vehicles | T09 | D4 | S3 |
| RF-25 | Consultar categorías públicas y administrativas. | E08, E09 | Categories | T06 | D2 | S2 |
| RF-26 | Crear categoría. | E10 | Categories | T06 | D2 | S2 |
| RF-27 | Modificar nombre, descripción y estado de categoría. | E11 | Categories | T06, T09 | D2, D4 | S2, S3 |
| RF-28 | Eliminar categoría sin vehículos asociados. | E12 | Categories, Vehicles | T06, T10 | D7, D8 | S2, S3 |
| RF-29 | Listar consultas administrativamente. | E26 | Queries | T12 | D6 | S5 |
| RF-30 | Consultar detalle administrativo de consulta. | E27 | Queries | T12 | D6 | S5 |
| RF-31 | Cambiar estado de consulta. | E28 | Queries | T12 | D6 | S5 |
| RF-32 | Eliminar consulta. | E29 | Queries | T12 | D8 | S5 |

Los veintinueve requisitos funcionales de esta tabla se materializan mediante treinta endpoints. Algunos comparten endpoint y RF-09 requiere dos operaciones por la política de administradores aprobada.

## 2. Reglas y requisitos transversales

| Requisito / decisión | Verificación | Prueba | Demostración |
|---|---|---|---|
| Veinte precargas y categoría/imagen obligatorias | S8; cero huérfanos o vehículos sin imagen. | T14 | D0, D10 |
| Nombre de publicación | name derivado coherente con marca/modelo/versión. | T07, T08 | D3 |
| Autenticación y autorización | Privadas sin token/invalidado -> 401; permiso insuficiente -> 403. | T01, T02 | D1, D7, D9 |
| Validación previa al controller y reglas en service | Entradas inválidas rechazadas y SQL sin cambios indebidos. | T13 y suites de módulo | D7 |
| Errores centralizados | Formato estable, códigos correctos y sin datos internos. | T13, T16 | D7 |
| Unicidad de correo y categoría | Duplicados bloqueados también en SQL Server. | T01, T03, T06, T14 | D7 |
| Atomicidad de vehículo + imagen | Fallo de escritura relacionada revierte toda la operación. | T08 | D3; comprobación adicional en pruebas |
| Restricción de borrado de categoría | 409 con vehículos y relaciones intactas. | T06, T10 | D7 |
| Cascada/desvinculación al eliminar vehículo | Imágenes eliminadas; consultas preservadas con NULL. | T10 | D8 |
| Concurrencia de primer registro | Exactamente un éxito. | T01 | Pruebas automatizadas de apoyo a D1 |
| Concurrencia de recuperación | Exactamente un consumo exitoso. | T05 | Pruebas automatizadas de apoyo a D9 |
| Persistencia | Cerrar/reabrir aplicación sin pérdida de filas. | T15 | D10 |
| Correspondencia Model/DDL | Tipos, columnas, defaults, nullabilidad y asociaciones coherentes. | T14 | D0 |
| Seguridad de respuestas | Sin passwordHash, tokenHash ni secretos. | T16 | Transversal |
| Postman reproducible | JWT/IDs automáticos; environment exportado sin secretos. | Aserciones de colección | D0–D10 |

## 3. Catálogo de pruebas previsto

| Suite | Nivel y casos principales |
|---|---|
| T01 | Unitarias/integración: primer registro 201, intento posterior 409, dos altas iniciales concurrentes con un solo éxito, alta adicional ADMIN, rechazo sin JWT y de campos privilegiados. |
| T02 | Login válido/incorrecto; JWT ausente, inválido, vencido; usuario inactivo; validación de versión, algoritmo, emisor/audiencia y rate limiting. Rol insuficiente se verifica con identidad controlada en middleware, sin agregar CLIENTE a la base. |
| T03 | Perfil por identidad autenticada; actualización parcial; email duplicado; currentPassword requerido/correcto para cambiar email; revocación de JWT/recuperaciones sólo cuando corresponda. |
| T04 | Logout incrementa versión y rechaza JWT anteriores; nuevo login funciona. |
| T05 | Solicitud genérica para cuenta existente/inexistente; token hasheado, vencimiento, revocación previa, consumo único/concurrente, fallo SMTP compensado, contraseña anterior rechazada y nueva aceptada. |
| T06 | CRUD categorías, normalización, duplicados, estado activo y borrado bloqueado cuando hay vehículos. |
| T07 | Catálogo/listado administrativo, nombre derivado, detalle, búsqueda literal, filtro, paginación y lista vacía con 200. |
| T08 | Alta y edición Vehicle+VehicleImage, imagen principal, precio sin alteración y rollback real ante fallo posterior a la primera escritura. |
| T09 | active/available independientes; ocultamiento público por vehículo/categoría inactivos; detalle administrativo disponible. |
| T10 | Borrar vehículo con imagen y consulta; imágenes desaparecen, consulta conserva mensaje/estado y pierde vínculo; luego categoría vacía puede borrarse. Cubrir carreras entre referencia y borrado. |
| T11 | GET inicial 404, creación única 201, segundo POST 409, modificación y lectura persistida. |
| T12 | Consulta general/vinculada, phone opcional, estado inicial PENDING, GET sin cambios, tres estados permitidos, gestión protegida y eliminación. |
| T13 | JSON mal formado, Content-Type, límites, campos inesperados, PATCH vacío, tipos/IDs/estados inválidos, recursos inexistentes y formato de errores; SQL sin escrituras parciales. |
| T14 | Base real SQL Server: precargas, FK, UNIQUE, CHECK, singleton, orden único de imágenes y equivalencia del esquema con models. |
| T15 | Persistencia de datos luego de cerrar y volver a abrir la aplicación y su conexión. |
| T16 | Proyecciones seguras en endpoints y errores; sin contraseñas/hashes/tokens de recuperación en respuestas/logs. |

### Evidencia de autenticación y perfil

| Suites / requisitos | Archivos y evidencia ejecutada | Límite |
|---|---|---|
| T01 / RF-09 | tests/auth.test.js: primer ADMIN, cierre público, duplicados, alta ADMIN, concurrencia lógica y datos inválidos. | Repositories sustitutos; no acredita concurrencia del driver SQL. |
| T02 / RF-10 | tests/auth.test.js y tests/auth-config.test.js: login, bcrypt/JWT reales, expiración, algoritmo/emisor/audiencia, usuario inactivo, permisos y rate limit. | bcrypt coste 4 para escenarios HTTP; test separado comprueba coste 12 de producción. |
| T03 / RF-13/14 | Perfil, PATCH permitido, email duplicado, currentPassword, revocación al cambiar correo. | Persistencia sustituida. |
| T04 / RF-11 | Logout rechaza los dos JWT anteriores y permite un login nuevo. | Revocación comprobada en flujo HTTP con repository sustituto. |
| T05 / RF-12 | Hash/vencimiento, respuesta genérica, uso único/concurrente, revocación previa, rollback, fallo SMTP compensado; tests/smtp-sender.test.js comprueba el adaptador. | Envío controlado; recepción real pendiente. |
| T13/T16 (parcial) | Validación previa a controller, respuestas uniformes y sin hash/token de recuperación. | Cobertura sólo de rutas actuales. |
| T14 (fundamentos) | npm run test:sql: restricciones y 69 columnas reales; sp_getapplock comprobado con adquisición y liberación por rollback. | Conexión sqlcmd/Windows; no equivale a ejecutar repositories Sequelize. |

Resultado histórico de autenticación: 97 tests aprobados y una integración SQL omitida. `tests/auth-sql.integration.test.js` implementa el recorrido HTTP con repositories reales, activable mediante `npm run test:auth:sql`. Requiere base exclusiva y credenciales compatibles. El comando se detiene antes de conectar si no se configuró DB_NAME de pruebas. No se probó con SQLite ni se cambió el modo Windows de la instancia SQL.

### Evidencia de vehículos e imágenes — U9

| Suites / requisitos | Evidencia | Límite |
|---|---|---|
| T07 / RF-03/04/05/06/17 y U9 | tests/vehicles.test.js: público/ADMIN, detalle, búsqueda por cinco campos incluyendo nombre compuesto, caracteres literales, categoría/condición/disponibilidad, página/total/orden/lista vacía. | Repositories sustitutos en HTTP. |
| T08 / RF-18/19, parte de RF-23 | Alta/edición parcial, nombre derivado, decimal canónico, imágenes ordenadas, una principal, omisión conserva galería, reemplazo, rollback y dos ediciones concurrentes. | Rollback/concurrencia lógicos con unidad de trabajo sustituida; integración real preparada por separado. |
| T09 / RF-21/22 | Flags independientes, rutas protegidas, categoría inactiva oculta sin cambiar Vehicle.active, nuevas asignaciones rechazadas y conservación de la actual. | HTTP/services sin driver real. |
| T10 / RF-20 | Borrado de vehículo/imágenes conserva consulta en fixture. tests/sql/constraints.sql verifica CASCADE/SET NULL físicos en SQL Server local. | El recorrido HTTP → FK real queda en prueba optativa. Esta evidencia histórica no acredita el CRUD de categorías ni el de consultas, implementado posteriormente en fases 8/9. |
| T13/T16 | Validaciones de bodies/query/IDs, precios/años/URLs, límites de imágenes, campos privilegiados, orden inválido, permisos, errores seguros y rechazo de JWT inválido. | Pruebas HTTP completas con persistencia sustituida. |
| Repository y unidad de trabajo | tests/vehicle-repository.test.js verifica SQL generado MSSQL, búsqueda escapada, filtros públicos, orden/paginación/count distinto, HOLDLOCK de categoría, transacción compartida y propagación del fallo para rollback. | Inspección del dialecto y mocks, no conexión tedious. |
| SQL Server local | 23 SELECT generados por VehicleRepository ejecutados mediante sqlcmd: siete órdenes, búsqueda/filtros/count, imágenes separadas y detalle público/administrativo. Sin escrituras. También pasaron restricciones y comparación de 69 columnas mediante test:sql. | Ejecuta SQL del repository con autenticación Windows; no sustituye integración del driver Sequelize. |

**Resultado histórico previo a fases 8/9:** `npm test -- --silent`: 165 pruebas aprobadas en ocho suites; cuatro pruebas omitidas en dos suites (una de auth y tres de vehículos). `npm run check`: correcto. `npm run test:sql -- '.\SQLEXPRESS'`: correcto, tras ejecutarlo fuera del entorno restringido que impedía autenticación Windows.

En aquella fase, `npm run test:vehicles:sql` se detuvo antes de conectar por falta de DB_NAME/credenciales de pruebas. Luego se ejecutó en `TossiMotors_tpo_test`: 3/3 casos aprobados, con HTTP, precio, búsqueda, visibilidad, persistencia, borrado y rollback real de alta/edición. Preparación y límites: [vehicles.md](vehicles.md). D3/D4/D8 de la demostración manual siguen pendientes.

Los pasos D1/D9 y las integraciones pendientes no se marcan completos como demostración real hasta configurar base/SMTP y ejecutarlos. Detalles de entorno: [authentication.md](authentication.md).

### Evidencia de consultas e institucional — fases 8/9

Pedido posterior del usuario: implementar Query y BusinessInfo por capas, pruebas y demostración SQL/Postman. E26–E29 pasan de /admin/queries a /queries y E22–E29 validan con 400, por instrucción explícita; no se modifican rutas/códigos de módulos terminados. La excepción autorizada conserva E22 GET /business, E23 POST /admin/business y E24 PATCH /admin/business: creación separada y actualización parcial, sin PUT/upsert ni aliases. B5 mantiene email obligatorio; el vínculo Query conserva la regla aprobada de visibilidad del vehículo. No hay cambio de modelo ni esquema: docs/data-model.md, modelos, asociaciones y DDL se conservan. Sus observaciones históricas de estado no sustituyen esta evidencia actual.

| Suites / requisitos | Evidencia | Límite |
|---|---|---|
| T12 / RF-08/29/30/31/32 | tests/queries.test.js: alta pública sin token, PENDING fijo, phone opcional/nullable, email/requeridos/ID/fechas, vínculo visible, inexistente/oculto, permisos, detalle, filtros de tres estados, paginación/orden, cambios de estado, 404 y eliminación 204. | HTTP/services reales; repositorios sustitutos. No se envía correo. |
| T10 / RF-20 | Consulta creada vía HTTP y vehículo borrado por su endpoint: conserva mensaje/estado/fechas y vehicleId=NULL en fixture. test:sql comprueba SET NULL físico, estados y conservación en SQL Server. | La prueba física usa sqlcmd, no el driver tedious ni el nuevo recorrido HTTP. |
| T11 / RF-01/02/15/16 | tests/business-info.test.js: GET inicial 404; POST ADMIN 201 y duplicado 409; PATCH 200; singleton/concurrencia lógica; lectura desde otra app; preservación de campos; validación y permisos. | Estado sustituido; otra instancia Express no equivale a persistencia SQL ni reinicio del proceso. |
| T13/T16 | 400 antes del controller; JWT ausente/inválido 401 y rol controlado 403; proyecciones explícitas, recibo mínimo y errores seguros, sin secretos. | Roles de prueba en fixture; no se amplía Users ni se modifica autenticación. |
| Repositorios / T14 parcial | tests/contact-repositories.test.js: MSSQL generado, LEFT JOIN, paginación/orden, HOLDLOCK, transacción compartida e id=1. | SQL generado y mocks, sin conexión del driver. |
| SQL Server local | 38 SELECT generados por QueryRepository/BusinessInfoRepository ejecutados mediante sqlcmd: tres estados × tres campos × ambos sentidos (count/list), detalle y singleton. demo-verification.sql también ejecutado correctamente. test:sql pasa restricciones y compara 69 columnas/7 modelos. | Sólo lectura para los SELECT nuevos; test:sql usa rollback y puede avanzar identities. No acredita escrituras de los nuevos repositories. |

**Resultados históricos de fases 8/9 (previos a la revisión integral):**

- Línea de base antes de modificar: 165 aprobadas, 4 omitidas; 8 suites aprobadas y 2 omitidas.
- Pruebas nuevas ejecutadas: 75 aprobadas en 3 suites (queries, business-info y contact-repositories).
- Suite final: 240 aprobadas, 7 omitidas, 247 totales; 11 suites aprobadas, 3 omitidas, 14 totales; 0 snapshots.
- npm run check: sintaxis JavaScript correcta.
- npm run test:sql -- '.\SQLEXPRESS': correcto fuera de la restricción de autenticación Windows; dentro del entorno restringido el primer intento falló al conectar. Pasaron precarga, 12 rechazos de restricciones, cascadas, SET NULL, estados, decimal, rollback y equivalencia de 69 columnas.
- npm run test:contact:sql: detenido antes de conectar, código de salida 1, por DB_NAME/credenciales de pruebas ausentes. Sus 3 casos optativos se omiten en la suite normal; las otras 4 omisiones son 1 de auth y 3 de vehículos, previamente existentes.
- No se ejecutó la colección en Postman ni un reinicio completo del backend; se verificaron estáticamente JSON, variables, scripts de captura, rutas, códigos y referencias documentales. No se acreditan D5/D6/D8/D10 completos.

La integración preparada en tests/contact-sql.integration.test.js usa HTTP y repositories reales, crea filas identificables y limpia sólo las propias en una base exclusiva sin seed. Comprueba CRUD/estados, SET NULL y singleton concurrente con lectura tras reconexión. No crea/borra bases ni altera el esquema. Preparación y recorrido manual: [checklist](first-delivery-checklist.md); [colección](../postman/TossiMotors.postman_collection.json); [SELECT](../database/demo-verification.sql).

**Archivos de fases 8/9:**

- Nuevos: src/controllers/query-controller.js; src/controllers/business-info-controller.js; src/routes/query-routes.js; src/routes/business-info-routes.js.
- Nuevos: src/services/query-service.js; src/services/business-info-service.js; src/repositories/query-repository.js; src/repositories/business-info-repository.js.
- Nuevos: src/validators/contact-input.js; src/validators/queries.js; src/validators/business-info.js; src/serializers/query.js; src/serializers/business-info.js.
- Nuevos: tests/helpers/contact-fixture.js; tests/queries.test.js; tests/business-info.test.js; tests/contact-repositories.test.js; tests/contact-sql.integration.test.js; scripts/test-contact-sql.js.
- Nuevos: postman/TossiMotors.postman_collection.json; database/demo-verification.sql.
- Modificados: src/container.js; src/routes/api.js; package.json; docs/api-contract.md; docs/traceability.md; docs/first-delivery-checklist.md.

La carpeta C:\TossiMotors no contiene metadatos .git: no se pudo comprobar el índice, cambios anteriores ni archivos versionados. .env no existe y node_modules existe localmente; .gitignore excluye ambos y sólo permite .env.example. La colección lleva token/credenciales vacíos; las pruebas usan datos sintéticos y secretos efímeros. No se creó repositorio Git ni se hizo commit/push/deploy.

### Evidencia de revisión integral — 24/09/2026

La solicitud de esa revisión exigió completar endpoints obligatorios y corregir problemas reales. Autorizó E08–E12, antes pendientes, sin ampliar el contrato. Informe histórico: [revisión y seguridad](../security_best_practices_report.md). Preparación vigente: [checklist](first-delivery-checklist.md).

| Requisitos | Evidencia nueva | Límite |
|---|---|---|
| T06 / RF-25–28, T09/T10 | tests/categories.test.js: 19 casos; CRUD, normalización, duplicados, validación, ocultamiento integrado, borrado ocupado, 404 y rollback. tests/category-repository.test.js: 2 casos de SQL generado y transacción. | HTTP/services con persistencia sustituida. |
| T02/T13/T16 | tests/access-control.test.js: 21 rutas ADMIN rechazan falta de JWT, token mal formado/revocado y rol insuficiente antes de llegar a los recursos. | Identidad de prueba para rol no ADMIN, sin ampliar enum SQL. |
| H01/T13/T16 | tests/health.test.js agrega rechazo de entradas en health, headers Helmet/CORS y regresión de URL mal codificada (antes 500, ahora 400 INVALID_URL). | HTTP real en Supertest. |
| Postman | tests/postman.test.js: cobertura exacta de 31 operaciones; scripts válidos y 47/49 solicitudes ejecutadas según escenario, con 5/3 solicitudes condicionales omitidas. IDs/JWT capturados y filas temporales eliminadas. | Adaptador acotado de pm y repositories sustitutos; no es ejecución en la app Postman. |
| T14 | test:sql pasa restricciones/precargas y compara 69 columnas en 7 modelos. Cinco SELECT generados por CategoryRepository y demo-verification.sql completo ejecutados con sqlcmd. | Autenticación Windows; no acredita recorrido HTTP/Sequelize/tedious. |
| T06 SQL preparado | tests/categories-sql.integration.test.js: 2 casos de CRUD/FK/visibilidad y alta concurrente, activables por test:categories:sql. | Omitidos sin DB_NAME/credenciales. |
| Dependencias | npm audit --json: 0 vulnerabilidades, código 0. | Fotografía del registro npm al momento de la revisión. |

Resultados exactos: línea de base 240 aprobadas, 7 omitidas, 247 totales; 11 suites aprobadas y 3 omitidas. Suite final: **288 aprobadas, 9 omitidas, 297 totales; 15 suites aprobadas, 4 omitidas, 19 totales; 0 snapshots**. npm run check pasó. Las 48 pruebas ejecutadas adicionales cubren hallazgos y riesgos concretos; las 2 nuevas pruebas SQL quedan preparadas. No hubo fallos en la suite inicial. Una reproducción adicional confirmó 500 con `/api/vehicles/%E0%A4%A`; se corrigió y agregó regresión.

db:check y los cuatro runners SQL HTTP se detuvieron con código 1 antes de conectar por configuración ausente. La instancia local está en modo Windows exclusivo (IsIntegratedSecurityOnly=1); la configuración actual del driver exige credenciales SQL. SQL por sqlcmd pasó al ejecutarlo con acceso a autenticación Windows fuera de la restricción inicial. Conteos reales: 20 vehículos, 20 precargas identificables, 4 categorías, 20 imágenes y 1 BusinessInfo. No se modificó el esquema, las precargas ni el modo de autenticación. No se envió correo real ni se ensayó reinicio completo de la API.

No existe `.git` en C:\TossiMotors. Estado/diff contra el historial no disponibles; el informe enumera los cambios comparados con una copia local tomada antes de editar. No se inicializó Git ni se hicieron commits, push o deploy.

### Evidencia de preparación final — 24/09/2026

Solicitud: comprobar primera entrega e instalación desde cero sin funciones adicionales. Al inicio no había base de pruebas y se limitaron las comprobaciones a lecturas. Posteriormente el usuario creó y autorizó `TossiMotors_tpo_test`; allí se ejecutaron las copias SQL y las pruebas de escritura. La base original se conservó.

| Requisitos | Evidencia nueva | Límite |
|---|---|---|
| Instalación | npm install sin node_modules previos: 449 paquetes; lockfile intacto; bcrypt funciona. 001/002/003 instalados en base de prueba separada. | No se modificó la base original. |
| H01 / infraestructura | db:check y npm start reales correctos; health 200; dos arranques completos de copia limpia con lecturas idénticas tras reinicio. | Health sólo indica vida HTTP; el reinicio leyó datos preexistentes. |
| T07/T11/T14 | GET reales catálogo/detalle/categorías/institucional; 20 vehículos, 20 imágenes, 4 categorías, 1 institucional y cero inconsistencias S8. Cuatro suites SQL HTTP: 9/9. | Recorrido manual Postman pendiente. |
| T14 Model/DDL | SELECT mediante Sequelize confirma 69 columnas/7 modelos, 4 FK y 34 CHECK habilitados/confiables. test:sql pasó precarga, 12 rechazos físicos, cascadas y rollback. | Prueba realizada en base separada. |
| T08/T13 | URL de imagen exige prefijo HTTPS absoluto; antes new URL normalizaba https:host pero SQL rechazaba el texto persistido. Regresiones HTTP/modelo verifican 422 antes de UoW. | No cambia endpoints ni esquema. |
| Pruebas SQL seguras | test:sql ya exige base explícita TossiMotors_*test; constraints.sql añade guarda dentro del lote de escritura. 25 casos rechazan destinos inseguros en los cinco runners. | Un nombre de prueba no sustituye autorización. |
| Postman/contrato | 31 operaciones, 52 solicitudes y 52 ejemplos sintéticos; scripts guardan token/IDs; test compara rutas/tabla de endpoints/variables/ejemplos y ambos recorridos. | Adaptador pm y repositorios sustitutos; falta app Postman + SQL de escritura. |
| Documentación | README, checklist, endpoints, instalación SQL, arquitectura, env ejemplo y referencias actualizados. | Revisión de Git pendiente por falta de .git. |
| Dependencias | npm audit --json: cero vulnerabilidades. | Consulta al registro al momento de revisión; avisos de deprecación no desaparecen. |

Resultado: **318 tests aprobados, 9 omitidos, 327 totales; 16 suites aprobadas, 4 omitidas, 20 totales; 0 snapshots**. `npm run check` pasa. Los 30 casos nuevos corresponden a 25 guardas de runners y 5 regresiones de imágenes. Las comprobaciones adicionales de Postman amplían un test existente. La primera exportación JSON de Jest falló por permisos después de ejecutar tests correctos; la repetición sin exportación finalizó con código 0.

Las 9 integraciones omitidas por `npm test` se ejecutaron por separado en la base de prueba: auth 1/1, vehículos 3/3, categorías 2/2 y consultas/institucional 3/3. `test:sql` también pasó restricciones y comparación de modelo. D1–D10 en Postman, recepción SMTP y evidencia visual antes/después quedan pendientes.

Git devolvió `fatal: not a git repository (or any of the parent directories): .git`. No se inicializó repositorio, hizo commit, push, deploy ni frontend. Se entrega un inventario de ediciones de esta sesión; no hay diff contra historial Git. Estado final y tareas manuales en [checklist](first-delivery-checklist.md).

## 4. Extras aplazados

| Requisito | Función | Estado |
|---|---|---|
| RF-07 | Filtros combinados avanzados. | U9 implementa condición/disponibilidad; filtros por marca, combustible y rangos de precio siguen posteriores. |
| RF-23 | Gestión de múltiples imágenes, orden y eliminación individual. | U9 implementa galería ordenada por reemplazo del array completo; sin endpoint de eliminación individual. |
| RF-24 | Destacados. | Después; featured queda en modelo con false. |
| Extras O1 | Dashboard, promociones/novedades y correo del formulario de contacto. | Después. Recuperación de contraseña permanece obligatoria. |
| Propuesta inicial P6 | 360° y personalización. | Excluidos del alcance actual conforme P1 y plan aprobado. |
| Mockups | Cambio directo de contraseña y funciones visuales adicionales. | No se convierten automáticamente en obligaciones de esta entrega. |

## 5. Mantenimiento

Adaptación de fundamentos al ejemplo M8: `src/models/*.model.js` separa entidades, `src/models/associations.js` conserva relaciones y `src/routes/api.js` reúne routers. Las pruebas iniciales de modelos/configuración/health y la comparación SQL cubren esta reorganización. No acredita ejecución de las suites funcionales T01–T16 ni implementación de E01–E30. Detalle: [adaptación de la cátedra](catedra-adaptation.md).

Al cambiar un requisito o endpoint, actualizar esta matriz, contrato HTTP, SELECT, prueba y recorrido de demostración. No renumerar RF de los documentos de origen silenciosamente. Toda excepción al alcance aprobado debe quedar justificada y enlazada a la decisión del usuario.

## Segunda entrega — etapa 04 (19/11/2026)

E01–E07 y E30: registro inicial, altas ADMIN, perfil, sesión y recuperación conectados desde React. Validaciones y errores en AccountForm; diferencia INVALID_CREDENTIALS/UNAUTHENTICATED en AuthContext. Evidencia: 31 pruebas frontend, 320 backend, check y build; circuito HTTP/SQL con cuentas temporales y transporte de correo en memoria. Recepción SMTP real y recorrido visual manual pendientes. [Detalle, límites y reproducción](frontend-stage-04.md).

## Segunda entrega — etapa 05 (19/11/2026)

E08–E12: panel completo de categorías, formulario compartido de alta/edición y eliminación confirmada por nombre. Catálogo obtiene sólo activas desde E08 público. Evidencia: 35 pruebas frontend, 320 backend; HTTP/SQL real (temporal #22 eliminada, ocupada #16 protegida con 409, S2/S3 idénticos). Vehículo inactivo protegido en prueba con dobles. Build/check aprobados; recorrido visual manual y ensayo con unidad temporal de etapa 06 preparados. [Guía y evidencia](frontend-stage-05.md).

## Segunda entrega — etapa 06 (19/11/2026)

E15–E21 conectados a panel de vehículos, menú lateral y formulario compartido B4. Galería omitida/reemplazada y controles independientes. Evidencia: 40 pruebas frontend, 320 backend, check/build; HTTP/SQL con vehículo 39 y categoría 23 temporales eliminados. Consulta 6 conservada PENDING con vehicleId=null; S3/S4 y mensaje verificados. Recorrido visual manual pendiente. [Guía y resultados](frontend-stage-06.md).

## Segunda entrega — etapa 07 (20/11/2026)

E22–E29: bandeja con filtro, paginación, estado explícito y borrado confirmado; formulario institucional con POST ante 404 y PATCH ante registro existente. Evidencia en esta laptop: 44 pruebas frontend y build; HTTP/SQL S5/S6 en `TossiMotors_tpo_test` con consultas, categoría, vehículo y administrador temporales limpiados; conteos de filas antes/después iguales. Alta institucional sin registro cubierta con dobles; recorrido visual y recepción SMTP pendientes. [Detalle y reproducción](frontend-stage-07.md).

## Segunda entrega — etapa 08 (20/11/2026)

Cinco láminas contrastadas con Inicio, catálogo, ficha y panel. Navegador a 1440×900, 390×844 y anchos intermedios sin overflow; seis estados de la lámina 5 reproducidos, incluida caída temporal y recuperación. Veinte URL HTTPS de marcadores respondieron 200, pero siguen pendientes fotos identificables y moneda. Galería/API sin cambios; cabeceras locales y etiquetas de foto corregidas. 44 pruebas frontend y build aprobados; datos temporales limpiados. [Evidencia y decisiones](frontend-stage-08.md).

## Segunda entrega — etapa 09 (20/11/2026)

Revisión integral H01 y E01–E30 en esta laptop. [Registro único de pantalla, acción, evidencia y estado](frontend-stage-09.md). S5 persistió tras reinicio; S8 confirmó 20 precargas y cero relaciones rotas. Recepción SMTP y E23 SQL sobre base sin seed pendientes.

## Segunda entrega — etapa 10 (20/11/2026)

Paquete docente local con las siete piezas, proyectos separados y manual Windows. ZIP extraído y comprobado; instalación de dependencias, pruebas y build aprobados desde la copia. Instalación SQL en base nueva, SMTP real y ensayo del compañero pendientes. [Índice, evidencia y límites](frontend-stage-10.md).

## Destacados de Inicio — pedido adicional del 20/11/2026

Por solicitud explícita del usuario se reemplazó la vista previa de Inicio por Destacados: hasta tres usados disponibles, ordenados por menor kilometraje desde E13 (condition=USED, available=true, sortBy=mileage, sortOrder=asc). Reutiliza VehicleCard por ID, muestra kilometraje y precio real y agrega una etiqueta visual. Es una selección automática relativa al catálogo, no una oferta ni una comparación de precio de mercado; no modifica el campo legacy featured ni incorpora un control ADMIN. Las publicaciones y categorías inactivas quedan excluidas por la API pública. Se verificó respuesta HTTP local, 46 pruebas frontend aprobadas y build aprobado.
