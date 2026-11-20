# Plan aprobado del backend de Tossi Motors

## Estado

Plan aprobado por el usuario, basado en el análisis del 23/09/2026 y ampliado por U9. H01 y E01–E30 están implementados: autenticación/perfil, categorías, vehículos/imágenes, consultas e institucional. La colección Postman y los manuales están preparados. La [trazabilidad](traceability.md) distingue tests con repositorios sustitutos y lecturas SQL reales de las escrituras SQL y recepción SMTP pendientes. La preparación final no incorpora nuevas funcionalidades.

Documentos relacionados: [fuentes](source-map.md), [contrato HTTP](api-contract.md), [modelo y verificación SQL](data-model.md), [trazabilidad](traceability.md) y [criterios de entrega](first-delivery-checklist.md).

## 1. Objetivo y primera entrega

Demostrar un backend funcionando el 25/09/2026:

1. Mostrar los endpoints implementados.
2. Ejecutarlos desde Postman o herramienta equivalente.
3. Mostrar las respuestas y códigos HTTP.
4. Verificar los efectos en SQL Server.
5. Mostrar el estado anterior y posterior de las operaciones importantes.

Las consultas GET y el login no modifican datos de negocio. Toda operación de escritura debe tener una verificación SQL definida. La entrega final del TPO figura para el 20/11/2026; la primera entrega comprende backend y base de datos.

## 2. Stack

- Node.js, Express y JavaScript CommonJS.
- SQL Server, Sequelize y tedious.
- JWT mediante jsonwebtoken y hashing mediante bcrypt.
- express-validator para validar entradas antes del controller.
- dotenv para configuración y CORS con orígenes explícitos cuando sea necesario.
- Jest y Supertest para pruebas.
- Helmet para cabeceras útiles de la API y rate limiting en autenticación y consultas públicas.
- Adaptador SMTP detrás de IEmailSender; Nodemailer como dependencia específica propuesta en el plan aprobado.

No se incorporan microservicios, Docker, TypeScript, frontend ni infraestructura adicional para esta entrega. Las versiones compatibles se fijarán al implementar y se registrarán en package-lock.json; esta documentación no afirma haber verificado versiones disponibles.

## 3. Arquitectura y responsabilidades

Route -> Middleware -> Controller -> Service -> Repository -> Sequelize Model -> SQL Server.

| Capa | Responsabilidad | Límite |
|---|---|---|
| Route | Declara método, URL y middlewares. | No contiene consultas ni reglas de negocio. |
| Middleware | Autenticación, autorización, validación y manejo de errores. | La lógica de negocio corresponde al service. El middleware de errores se registra al final. |
| Controller | Recibe datos validados, llama al service y genera la respuesta HTTP. | No contiene reglas de negocio ni consultas Sequelize. |
| Service | Reglas de negocio y coordinación de transacciones. | No conoce req/res ni depende directamente de Sequelize. |
| Repository | Encapsula consultas y recibe el contexto de transacción. | No decide respuestas HTTP. |
| Model | Representa tablas, columnas y asociaciones. | Debe corresponder al esquema SQL físico. |
| Script SQL | Crea base, tablas, índices y restricciones. | No se sustituye por sync destructivo o alter automático. |

Una única configuración y una instancia compartida de Sequelize. `app.js` compone Express; `server.js` valida configuración, conecta y arranca el servidor. La configuración se carga antes de importar módulos que la utilizan.

Adaptación del ejemplo de la cátedra: un archivo `Nombre.model.js` por entidad y `routes/api.js` como router central. El registro de modelos recibe la conexión compartida y configura las asociaciones después de definir todas las entidades. La [comparación con el ZIP](catedra-adaptation.md) explica cada correspondencia y las diferencias aprobadas. Se conserva el alcance de fundamentos.

Los contratos de repositorios del UML se expresan en JavaScript mediante métodos documentados con JSDoc y pruebas de contrato. `container.js` conecta servicios, repositorios y adaptadores. Un contrato de unidad de trabajo permite al service coordinar transacciones sin importar Sequelize; su implementación usa la conexión compartida y pasa el contexto a los repositorios.

## 4. Alcance funcional normalizado

Se conservan los IDs de P1 para no romper referencias. La [matriz de trazabilidad](traceability.md) contiene los requisitos, endpoints, tablas, pruebas y demostraciones. U9 adelanta parte de RF-07 (condición/disponibilidad) y RF-23 (galería ordenada por URL); RF-24 y los demás extras quedan para después.

| Módulo | Requisitos de primera entrega |
|---|---|
| Catálogo público | RF-03/04/05/06: listado, detalle, búsqueda textual y filtro por categoría. |
| Autenticación | RF-09/10/11/12: primer registro, altas posteriores protegidas, login, logout y recuperación. |
| Perfil | RF-13/14: consultar/modificar los datos propios. |
| Institucional | RF-01/02/15/16: consulta pública, creación y modificación. |
| Vehículos | RF-17/18/19/20/21/22: gestión administrativa, imagen principal, activación y disponibilidad. |
| Categorías | RF-25/26/27/28: consulta y CRUD con integridad. |
| Consultas | RF-08/29/30/31/32: envío público y gestión administrativa. |

Crear y reemplazar imágenes integra RF-18/19. U9 autoriza además la galería múltiple de RF-23 mediante reemplazo del array completo, sin endpoints de eliminación individual. Las rutas de escritura pasan a /api/vehicles por esa misma solicitud. Detalles: [vehicles.md](vehicles.md).

## 5. Reglas de negocio

| ID | Regla |
|---|---|
| RN-01 | Correos de administradores únicos, en minúsculas y sin espacios exteriores. |
| RN-02 | El registro público sólo funciona mientras no exista ningún usuario; solicitudes concurrentes no pueden crear dos administradores iniciales. |
| RN-03 | Las altas posteriores exigen ADMIN autenticado. El servidor asigna ADMIN; el cliente no elige rol. |
| RN-04 | Visitantes sin registro ni login para navegación y consultas. |
| RN-05 | Cada vehículo pertenece a una categoría existente. |
| RN-06 | Cada vehículo se crea con 1..50 imágenes. La posición cero es la única principal; reemplazo de galería completo y transaccional. |
| RN-07 | No se elimina una categoría con vehículos, aunque estén inactivos. |
| RN-08 | active controla publicación y available indica disponibilidad. Un vehículo no disponible puede seguir publicado. |
| RN-09 | Query.vehicleId y el teléfono de la consulta son opcionales. |
| RN-10 | Una nueva consulta comienza PENDING; sólo ADMIN cambia el estado. |
| RN-11 | Estados permitidos: PENDING, READ, ANSWERED. |
| RN-12 | Leer una consulta no modifica su estado; se requiere PATCH explícito. |
| RN-13 | Borrar vehículo elimina imágenes y conserva consultas con vehicleId NULL. |
| RN-14 | Como máximo un registro de información institucional. |
| RN-15 | Al menos veinte vehículos precargados, cada uno con categoría e imagen. |
| RN-16 | Las respuestas no exponen contraseñas, hashes ni secretos. |

Decisiones aprobadas complementarias:

- `available` es el nombre canónico, normalizando los UML anteriores.
- `Vehicle.name` se deriva de brand, model y version opcional; no se duplica una columna.
- Categoría inactiva: oculta sus vehículos públicamente, sin modificar Vehicle.active; no admite nuevas asignaciones. Una actualización que conserva la categoría existente no constituye una nueva asignación.
- `featured` se conserva con predeterminado false y no se modifica mediante endpoints de esta entrega.
- La descripción de la publicación no se limita a los 500 caracteres del mockup ni se impone precio mínimo de $1.000.000.
- Imágenes mediante URL HTTPS persistida; sin subida ni descarga de archivos desde el backend.

## 6. Autenticación y recuperación

### Registro y autorización

E01 crea el primer administrador con transacción y protección de concurrencia en SQL Server. La comprobación de ausencia y el INSERT deben formar una operación protegida con aislamiento/bloqueo adecuado. No alcanza un COUNT seguido de INSERT sin protección. Una segunda solicitud devuelve 409. Se comprueba la existencia de cualquier usuario, no sólo usuarios activos.

E30 crea administradores posteriores con JWT válido y rol ADMIN. El alta inicial se prepara localmente antes de exponer el servicio.

### Contraseñas y JWT

- bcrypt con factor inicial 12; mínimo doce caracteres y máximo 72 bytes UTF-8, sin truncamiento silencioso.
- JWT con duración de una hora; identificador de usuario y versión del token.
- Algoritmo, emisor y audiencia verificados explícitamente; secreto de firma por entorno.
- Cada petición privada verifica JWT, existencia/estado del usuario, rol y coincidencia de tokenVersion.
- Sin cookies de autenticación ni refresh tokens en este alcance; Postman usa Authorization: Bearer.
- Sin passwordHash en respuestas, mensajes de error ni logs.

### Logout y cambio de correo

E03 incrementa tokenVersion de forma atómica: invalida todos los JWT anteriores de esa cuenta, no únicamente el token usado para el logout. La verificación es SQL S1 + rechazo HTTP del token anterior.

Cambiar el correo por E07 requiere currentPassword. Si cambia el correo normalizado, una transacción actualiza el usuario, incrementa tokenVersion y revoca recuperaciones pendientes. La respuesta indica reauthenticationRequired=true. Un cambio sólo de nombre/teléfono no invalida sesiones.

### Recuperación

1. E04 recibe email y responde 202 genérico exista o no la cuenta.
2. Para cuenta válida, genera token aleatorio de 32 bytes y guarda sólo SHA-256 en PasswordResetTokens.
3. Duración: veinte minutos. Una nueva solicitud revoca recuperaciones anteriores pendientes, incluso vencidas.
4. IEmailSender envía el mecanismo a la casilla. El token no aparece en la respuesta pública ni en logs.
5. E05 valida token, vencimiento y uso. Una transacción cambia el hash, consume el token, revoca otros pendientes e incrementa tokenVersion.
6. Dos consumos simultáneos producen un solo éxito.

Si falla el envío, revocar el token correspondiente y registrar diagnóstico interno sin secretos; mantener la respuesta genérica. SQL y SMTP no forman una transacción distribuida: esa revocación es una compensación explícita. La demostración exige recepción real y no se considera completa sólo por recibir 202.

El adaptador Nodemailer SMTP está implementado; proveedor/casilla pendientes de configurar. En pruebas se usa un adaptador controlado; en la demostración se copia desde el correo el token para Postman. Los nombres vigentes son `/auth/forgot-password` y `/auth/reset-password`, por solicitud posterior del usuario. Configuración, límites por IP y significado de logout: [authentication.md](authentication.md).

## 7. Validación, errores y seguridad acotada

Tres niveles: express-validator para tipos/formato/campos admitidos; services para reglas de negocio; SQL para restricciones de integridad. El [contrato](api-contract.md) define errores uniformes y códigos.

- Rechazar campos inesperados y PATCH vacío.
- Rechazar strings donde se espera booleano; IDs enteros positivos.
- Sólo ZERO_KM/USED y los tres estados de consulta aprobados.
- No pasar req.body/req.query directamente a Sequelize.
- Consultas parametrizadas; búsqueda textual literal.
- Cuerpos JSON limitados inicialmente a 64 KB.
- Helmet para cabeceras útiles de API; reducir exposición de detalles del framework.
- Rate limiting por IP en memoria: registro/alta ADMIN 10/hora, login/reset 10/15 minutos, forgot 5/15 minutos, PATCH perfil 30/15 minutos. Los límites de consultas públicas se agregarán con ese módulo.
- CORS con lista explícita de orígenes cuando sea necesario; Postman no lo requiere.
- Error centralizado sin stack, SQL interno, contraseñas o tokens en la respuesta.
- No confundir un fallo de conexión SQL con credenciales inválidas: corresponde 503 cuando la dependencia está indisponible.

## 8. Pruebas

Jest prueba services con repositorios sustitutos. Supertest verifica HTTP completo contra SQL Server exclusivo de pruebas. No reemplazar por SQLite las verificaciones de restricciones, transacciones o cascadas.

Suites T01–T16 y cobertura están en [traceability.md](traceability.md). Cada módulo se verifica durante su fase, no sólo al final.

- Datos sintéticos, base separada y limpieza de filas propias de las pruebas.
- No asumir que una transacción externa a Supertest revierte escrituras de conexiones independientes.
- Probar errores sin cambios indebidos, conflictos concurrentes, rollback de operaciones compuestas y persistencia al reiniciar.
- Pruebas de esquema real y correspondencia Sequelize/SQL.
- Correo sustituido en pruebas; recepción real como criterio de demostración.
- No se fija un porcentaje de cobertura artificial: todos los requisitos y casos críticos de la matriz deben tener pruebas aprobadas.

## 9. Estructura prevista para implementación

La instrucción posterior del usuario fija `src/` y `database/` en la raíz. Reemplaza la ubicación preliminar `backend/` y sus nombres SQL. La estructura implementada en fundamentos es:

```text
TossiMotors/
  AGENTS.md
  docs/
    source-map.md
    backend-plan.md
    api-contract.md
    data-model.md
    traceability.md
    first-delivery-checklist.md
  package.json
  package-lock.json
  .env.example
  .gitignore
  README.md
  src/
    app.js
    server.js
    config/
    database/
    routes/
    middlewares/
    controllers/
    services/
    models/
    errors/
  database/
    001-create-database.sql
    002-schema.sql
    003-seed.sql
  scripts/
    check-db.js
    check-syntax.js
    test-sql.js
  tests/
    health.test.js
    config.test.js
    models.test.js
    sql/constraints.sql
```

Auth, users, categories, vehicles, queries y business están implementados por capas con composición en container. Autenticación incluye adaptadores bcrypt/JWT/SMTP. El README, api-endpoints.md, database-installation.md y architecture-explanation.md describen la entrega; la estructura anterior registra los fundamentos iniciales, no el inventario completo actual.

## 10. Fases

| Fase | Trabajo | Condición para avanzar |
|---|---|---|
| F1 | Consolidar diccionario, reglas y contrato. | Documentación base consolidada. |
| F2 | Scripts de base/esquema/precargas y modelos. | Veinte vehículos; S8 sin inconsistencias. |
| F3 | Configuración, conexión, composición, validación y errores. | Implementados. Conexión Sequelize, arranque y lecturas SQL reales comprobados en la preparación final. |
| F4 | Registro inicial, altas administrativas, login, perfil y logout. | T01–T04 y acceso privado comprobados. |
| F5 | Categorías, vehículos e imagen principal. | CRUD, visibilidad y transacciones comprobados. |
| F6 | Institucional y consultas. | Operaciones y relaciones comprobadas. |
| F7 | Recuperación y correo. | Uso único, vencimiento y recepción comprobados. |
| F8 | Colección, environment, documentación y ensayo integral. | Todas las pruebas y D0–D10 completos. |

Los scripts separan base, esquema y precargas. La precarga es para base nueva, rechaza duplicación y no borra datos. Incluye institucional: E23 devuelve 409 en una base precargada. Los SELECT S1–S8 están en database/demo-verification.sql.

Verificación acumulada y actual en [traceability.md](traceability.md). La base existente contiene 20 vehículos, 20 imágenes, 4 categorías e institucional único. Se compararon 69 columnas por lecturas Sequelize. Existe configuración .env local y la conexión funciona. El usuario confirmó que no hay base separada autorizada: no se repitió instalación ni pruebas de escritura. SMTP y ensayo integral permanecen pendientes. Las condiciones de F4–F8 describen aceptación completa, no certifican por sí mismas su ejecución real.

## 11. Entregables y aceptación

Colección de treinta endpoints más health, environment sin secretos, JWT/IDs automáticos, guía de demostración, SELECT, scripts, veinte precargas, manual de instalación, trazabilidad y pruebas automatizadas. Se completaron los artefactos; el ensayo SQL de escritura y correo real siguen pendientes.

El detalle de Postman, D0–D10 y los criterios exactos están en [first-delivery-checklist.md](first-delivery-checklist.md). Ningún criterio de implementación se marca cumplido por estar escrito en este plan.

## 12. Fuera de primera entrega

- RF-07 restante: filtros por marca, combustible y rangos de precio; condición/disponibilidad implementados por U9.
- RF-23 restante: eliminación individual por endpoint; galería y orden mediante array implementados por U9.
- RF-24: administración de destacados; conservar campo featured=false.
- Dashboard, promociones/novedades y correo automático por consultas de contacto.
- Visualizador 360° y personalización.
- Subida y almacenamiento de archivos de imagen.
- Cambio directo de contraseña desde perfil, mostrado sólo en mockups; la recuperación sí integra esta entrega.
- Frontend, sujeto a solicitud explícita para su fase posterior.

## 13. Pendientes

Moneda de price, proveedor/casilla SMTP, instalación SQL nueva y ensayo de escrituras en base separada autorizada pendientes. Los UML externos requieren correcciones ya identificadas; el [mapa de fuentes](source-map.md) distingue decisiones resueltas de artefactos pendientes.
