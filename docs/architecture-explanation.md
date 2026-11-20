# Arquitectura del backend

Node.js, Express, CommonJS, Sequelize y SQL Server mediante tedious. La separación permite probar HTTP/negocio con repositorios sustitutos y verificar persistencia SQL por separado. Ver [contrato](api-contract.md), [modelo](data-model.md) y [README](../README.md).

```text
Cliente HTTP -> app.js -> routes/api.js -> router del módulo
  -> autenticación/autorización y validación
  -> controller -> service -> repository -> model
  -> conexión Sequelize compartida -> tedious -> SQL Server
```

| Capa | Responsabilidad | Ejemplos |
|---|---|---|
| Route | Método, URL y orden de middleware; app.js agrega /api. | src/routes/api.js, vehicle-routes.js. |
| Middleware / validator | JWT/ADMIN, entradas admitidas, límites y tipos; produce req.validated. | src/middlewares/authenticate.js, authorize.js; src/validators/vehicles.js. |
| Controller | Traduce HTTP, llama service y define status/body. | src/controllers/vehicle-controller.js. |
| Service | Reglas de negocio, existencia, visibilidad, conflictos y transacciones; desconoce req/res. | src/services/vehicle-service.js, auth-service.js. |
| Repository | Consultas Sequelize; recibe transacción cuando corresponde. | src/repositories/vehicle-repository.js. |
| Model | Tablas, tipos, validadores, asociaciones y proyecciones seguras. | src/models/*.model.js, associations.js. |
| SQL | PK, FK, CHECK, UNIQUE, defaults e índices físicos. | database/002-schema.sql. |

Los serializers construyen respuestas permitidas. Los controllers no aplican reglas comerciales ni consultan Sequelize. src/container.js compone services, repositories y adaptadores e inyecta dobles en tests.

## Arranque y conexión

src/server.js carga variables, valida SQL/JWT/SMTP, define modelos y autentica SQL antes de escuchar. src/database/connection.js mantiene una sola instancia compartida y su pool; no crea conexiones por repositorio. Los modelos se registran una vez sobre esa instancia. La parada cierra servidor y conexión.

src/app.js puede cargarse sin arrancar el servidor para Supertest. Health comprueba vida HTTP; db:check comprueba SQL. Esto no significa que npm start omita la conexión.

001/002/003 instalan el esquema. No hay sync force ni alteración automática al iniciar. Siete tablas y 69 columnas físicas: Vehicle.name es virtual, derivado de marca/modelo/versión.

## Ejemplo: vehículo e imágenes

POST /api/vehicles exige ADMIN. El validador rechaza campos desconocidos, tipos/precios inválidos y galería vacía. El service comprueba categoría existente/activa y crea vehículo e imágenes en una transacción. El repository ejecuta Sequelize; si una escritura falla, se revierte todo. El controller devuelve 201.

Las imágenes son URLs absolutas HTTPS sin credenciales; no se descargan ni suben archivos. La primera tiene displayOrder=0 y es principal. PATCH con images reemplaza la galería; omitirlo la conserva. SQL impone orden único por vehículo; negocio impone al menos una imagen/principal.

active controla publicación y available disponibilidad. Una categoría inactiva oculta sus vehículos al público sin cambiar su active. Al borrar un vehículo, SQL elimina imágenes por CASCADE y conserva consultas con vehicleId=NULL por SET NULL. Una categoría ocupada no se puede borrar. BusinessInfo usa id=1 como singleton. Modelos y DDL comparten esas relaciones.

## Autenticación y errores

El registro público crea sólo el primer ADMIN con transacción/bloqueo SQL. Altas posteriores exigen ADMIN. bcrypt guarda hashes y JWT dura una hora; cada petición privada comprueba usuario activo, rol y tokenVersion. Logout incrementa esa versión para revocar JWT previos. Cambiar email exige contraseña actual y revoca sesiones/recuperaciones según el contrato.

Recuperación guarda sólo SHA-256 del token, con vencimiento y uso único. SMTP es un adaptador: las pruebas sustituyen envío; demostrar recuperación exige recepción real. Un 202 genérico no prueba entrega.

AppError expresa fallos esperados. El middleware central error-handler.js devuelve código, mensaje y requestId, sin stack/SQL/secretos. Formato se valida antes del controller, negocio en services e integridad en SQL. Consultas/institucional usan 400 para validación; otros módulos 422. Ver [endpoints](api-endpoints.md).

## Verificación

npm test cubre HTTP, permisos, reglas y repositorios con persistencia sustituida, además de SQL generado por MSSQL. Las cuatro suites explícitas de integración pasaron sobre `TossiMotors_tpo_test`, base separada autorizada; comprobaron transacciones reales y escrituras. [Trazabilidad](traceability.md) relaciona RF, endpoint, tabla, test y SELECT; [checklist](first-delivery-checklist.md) distingue evidencia real y tareas manuales.
