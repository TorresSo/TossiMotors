# Modelo de datos de Tossi Motors

## Estado y convenciones

Diseño implementado en los modelos y los tres scripts de fundamentos. Los scripts se ejecutaron en SQL Server local y se compararon sus 69 columnas con los siete modelos. Están implementados autenticación/perfil, categorías, vehículos/imágenes, consultas e institucional. La revisión integral confirmó los tipos físicos sin cambios de esquema. La ampliación de galería U9 no modifica el esquema. Fundamentos y diferencias respecto de los UML: [source-map.md](source-map.md). Uso HTTP: [api-contract.md](api-contract.md).

- SQL Server; tablas explícitas bajo `dbo`.
- Sequelize con nombres de tabla explícitos y una conexión/configuración compartida.
- PK enteras `INT IDENTITY`, conservando los IDs del dominio. BusinessInfo usa el valor fijo 1, sin identidad automática.
- Textos NVARCHAR para español; longitudes aquí definidas son decisiones técnicas aprobadas.
- Fechas `DATETIMEOFFSET(3)` manejadas en UTC.
- Las seis entidades principales tienen `createdAt` y `updatedAt`, obligatorios y administrados por el servidor. PasswordResetToken tiene sus fechas específicas.
- `NULL` sólo en atributos expresamente opcionales. Textos obligatorios no admiten vacío ni sólo espacios.
- El script SQL crea físicamente tablas, FK, CHECK e índices. Los modelos deben coincidir; no usar sync force ni alter automático para entregar.
- Los datos de contraseña y recuperación nunca forman parte de los DTO públicos.

## 1. Diccionario

### User -> dbo.Users

| Atributo | Tipo SQL | Nulo / valor inicial | Restricción |
|---|---|---|---|
| id | INT IDENTITY | No | PK. |
| name | NVARCHAR(80) | No | No vacío. |
| surname | NVARCHAR(80) | No | No vacío. |
| email | NVARCHAR(254) | No | UNIQUE; normalizado en minúsculas y sin espacios exteriores; comparación insensible a mayúsculas. |
| phone | NVARCHAR(30) | No | Validación antes del controller. |
| passwordHash | NVARCHAR(255) | No | bcrypt; nunca contraseña en texto plano. |
| role | NVARCHAR(16) | No / ADMIN | CHECK: sólo ADMIN. Asignado por el servidor. |
| active | BIT | No / 1 | Cuenta habilitada. No hay endpoint para administrar estados de usuarios en esta entrega. |
| tokenVersion | INT | No / 0 | CHECK >= 0; incremento atómico para invalidar JWT. |
| createdAt, updatedAt | DATETIMEOFFSET(3) | No | UTC. |

No se agrega tabla de sesiones: JWT + verificación de User.tokenVersion. Logout invalida todos los JWT previos de la cuenta. No hay endpoint de eliminación de usuarios.

### Category -> dbo.Categories

| Atributo | Tipo SQL | Nulo / valor inicial | Restricción |
|---|---|---|---|
| id | INT IDENTITY | No | PK. |
| name | NVARCHAR(80) | No | UNIQUE insensible a mayúsculas; no vacío. |
| description | NVARCHAR(500) | Sí | Texto descriptivo. |
| active | BIT | No / 1 | Categoría visible y utilizable para nuevas asignaciones. |
| createdAt, updatedAt | DATETIMEOFFSET(3) | No | UTC. |

Desactivar categoría oculta públicamente sus vehículos sin actualizar Vehicle.active. Reactivarla vuelve a hacer visibles los vehículos cuyo propio active sea true. Una categoría ocupada no puede borrarse, aunque esté inactiva.

### Vehicle -> dbo.Vehicles

| Atributo | Tipo SQL | Nulo / valor inicial | Restricción |
|---|---|---|---|
| id | INT IDENTITY | No | PK. |
| categoryId | INT | No | FK Categories.id; sin borrado en cascada. |
| brand | NVARCHAR(80) | No | No vacío. |
| model | NVARCHAR(100) | No | No vacío. |
| version | NVARCHAR(100) | Sí | Vacío normalizado a NULL. |
| year | SMALLINT | No | CHECK entre 1 y 9999. No se inventa un intervalo comercial de años. |
| condition | NVARCHAR(10) | No | CHECK en ZERO_KM, USED. |
| price | DECIMAL(12,2) | No | CHECK >= 0. Sin mínimo de $1.000.000. |
| description | NVARCHAR(4000) | No | No vacía; no se adopta límite visual de 500. |
| fuelType | NVARCHAR(40) | No | No vacío; sin enumeración comercial nueva. |
| transmission | NVARCHAR(40) | No | No vacío; corregir el error transimission del UML. |
| mileage | INT | No / 0 | CHECK >= 0. No se impone una regla adicional de kilometraje según condición. |
| active | BIT | No / 1 | Decide si se publica, junto con el estado de la categoría. |
| available | BIT | No / 1 | Disponibilidad independiente de active. |
| featured | BIT | No / 0 | Conservado por compatibilidad; no editable en esta entrega. |
| createdAt, updatedAt | DATETIMEOFFSET(3) | No | UTC. |

**Nombre obligatorio de la publicación:** el modelo/DTO expone `name` derivado de brand + model + version opcional, con espacios normalizados. No se almacena una columna redundante ni se acepta name como entrada independiente. La consulta S3 reproduce esa derivación.

DECIMAL(12,2) admite hasta 9.999.999.999,99: es un límite de almacenamiento, no una regla comercial tomada del mockup. La API usa una representación decimal con dos posiciones y verifica su ida y vuelta sin alteración; ver [contrato](api-contract.md). La moneda está pendiente de documentar, sin conversiones incorporadas.

`available` prevalece como nombre canónico frente a `availability` de los UML anteriores. La URL de E20 conserva `/availability`, que identifica la operación HTTP.

### VehicleImage -> dbo.VehicleImages

| Atributo | Tipo SQL | Nulo / valor inicial | Restricción |
|---|---|---|---|
| id | INT IDENTITY | No | PK. |
| vehicleId | INT | No | FK Vehicles.id; ON DELETE CASCADE. |
| imageUrl | NVARCHAR(2048) | No | URL HTTPS válida; no vacía. |
| imageType | NVARCHAR(20) | No / PHOTO | Asignado por servidor en esta entrega. |
| displayOrder | INT | No / 0 | CHECK >= 0; UNIQUE con vehicleId. |
| createdAt, updatedAt | DATETIMEOFFSET(3) | No | UTC. |

La imagen principal ocupa displayOrder=0; isPrimary es un booleano derivado en el DTO, sin columna adicional. E17 crea vehículo e imágenes juntos; E18 reemplaza toda la galería cuando recibe images (1..50 objetos imageUrl). La aplicación asigna órdenes consecutivos desde cero y reemplaza el conjunto dentro de una transacción. Omitir images conserva filas e IDs. El backend no descarga la URL ni sube archivos; no hay endpoint de eliminación individual.

La relación admite varias imágenes y la API ya las administra por la instrucción posterior U9. Se conserva UNIQUE(vehicleId, displayOrder), que permite varias filas y una única posición cero. La garantía de al menos una principal pertenece a la aplicación. No introducir UNIQUE(vehicleId).

### Query -> dbo.Queries

| Atributo | Tipo SQL | Nulo / valor inicial | Restricción |
|---|---|---|---|
| id | INT IDENTITY | No | PK. |
| vehicleId | INT | Sí | FK Vehicles.id; ON DELETE SET NULL. |
| name | NVARCHAR(160) | No | No vacío. |
| email | NVARCHAR(254) | No | Email válido, sin unicidad: pueden existir varias consultas del mismo remitente. |
| phone | NVARCHAR(30) | Sí | Opcional. |
| subject | NVARCHAR(160) | No | No vacío. |
| message | NVARCHAR(4000) | No | No vacío. |
| status | NVARCHAR(10) | No / PENDING | CHECK en PENDING, READ, ANSWERED. |
| createdAt, updatedAt | DATETIMEOFFSET(3) | No | UTC. |

La consulta vinculada se admite para un vehículo públicamente consultable. `available=false` no impide preguntar mientras la publicación sea visible. Los estados se asignan explícitamente: no se exige una secuencia obligatoria entre ellos y un GET no modifica status. Marcar ANSWERED no envía correo automáticamente.

### BusinessInfo -> dbo.BusinessInfo

| Atributo | Tipo SQL | Nulo / valor inicial | Restricción |
|---|---|---|---|
| id | INT | No / 1 | PK + CHECK id=1: máximo un registro. |
| businessName | NVARCHAR(120) | No | No vacío. |
| description | NVARCHAR(4000) | No | No vacía. |
| address | NVARCHAR(250) | No | No vacía. |
| phone | NVARCHAR(30) | No | Contacto obligatorio. |
| email | NVARCHAR(254) | No | Email válido. |
| openingHours | NVARCHAR(500) | No | No vacío. |
| whatsapp | NVARCHAR(30) | Sí | Opcional. |
| instagram | NVARCHAR(2048) | Sí | Referencia de la red social prevista en el modelo. |
| createdAt, updatedAt | DATETIMEOFFSET(3) | No | UTC. |

No crear automáticamente el registro mediante PATCH: E23 lo crea y E24 lo modifica. Antes de la creación, GET/PATCH responden 404. Un segundo POST responde 409. La instrucción posterior de fundamentos incluye este registro en la precarga; por ello, una base precargada ya estará en el caso 409. Para probar el alta inicial se requiere una base de pruebas sin institucional, no borrado automático de la precarga.

### PasswordResetToken -> dbo.PasswordResetTokens

Entidad de infraestructura aprobada para recuperar contraseña; no es un nuevo módulo comercial.

| Atributo | Tipo SQL | Nulo / valor inicial | Restricción |
|---|---|---|---|
| id | INT IDENTITY | No | PK. |
| userId | INT | No | FK Users.id; ON DELETE CASCADE. |
| tokenHash | CHAR(64) | No | UNIQUE; SHA-256 del token, nunca el token recuperable. |
| createdAt | DATETIMEOFFSET(3) | No | UTC. |
| expiresAt | DATETIMEOFFSET(3) | No | CHECK posterior a createdAt; plazo de veinte minutos administrado por el servidor. |
| usedAt | DATETIMEOFFSET(3) | Sí | Momento de consumo. |
| revokedAt | DATETIMEOFFSET(3) | Sí | Momento de revocación. |

El token se genera con 32 bytes aleatorios. Un índice único filtrado por userId, para usedAt IS NULL y revokedAt IS NULL, impide dos recuperaciones pendientes. La expiración se verifica al consumir; no se incorpora una función de fecha actual al filtro del índice. Una nueva solicitud revoca la fila pendiente anterior aunque ya haya vencido.

## 2. Asociaciones

| Asociación | Cardinalidad | Borrado |
|---|---|---|
| Category -> Vehicle | 1 -> 0..*; Vehicle tiene exactamente una Category | NO ACTION. |
| Vehicle -> VehicleImage | 1 -> 1..* como regla funcional; imagen tiene exactamente un Vehicle | CASCADE. |
| Vehicle -> Query | 1 -> 0..*; Query refiere a 0..1 Vehicle | SET NULL. |
| User -> PasswordResetToken | 1 -> 0..*; token pertenece exactamente a un User | CASCADE. |
| BusinessInfo | Registro único, sin FK obligatorias | Sin endpoint de eliminación. |

## 3. Índices

| Índice / clave | Columnas | Propósito |
|---|---|---|
| PK por tabla | id | Identidad y búsquedas por recurso. |
| UQ_Users_Email | email | Evitar cuentas duplicadas, incluso bajo concurrencia. |
| UQ_Categories_Name | name | Evitar categorías duplicadas. |
| IX_Vehicles_Category_Active_Id | categoryId, active, id | Asociación y filtros de catálogo. |
| UQ_VehicleImages_Vehicle_Order | vehicleId, displayOrder | Orden único por vehículo. |
| IX_Queries_VehicleId | vehicleId | Relación y desvinculación al eliminar vehículo. |
| IX_Queries_Status_CreatedAt_Id | status, createdAt, id | Listado de consultas. |
| UQ_PasswordResetTokens_Hash | tokenHash | Búsqueda y unicidad del token almacenado. |
| UQ_PasswordResetTokens_PendingUser | userId, filtrado por usedAt/revokedAt nulos | Un pendiente por usuario. |

Los CHECK cubren enumeraciones, valores no negativos, fechas indicadas, textos obligatorios y el singleton institucional. La comparación de correo y nombre de categoría será insensible a mayúsculas y se documentará en el DDL.

No agregar una restricción única a brand/model/version/year: puede haber unidades con esas características repetidas. No agregar índices por cada booleano ni búsqueda full-text para veinte vehículos.

## 4. Límites de integridad y transacciones

Una FK no garantiza la existencia de un hijo. El mínimo de una imagen se garantiza por transacción Vehicle+VehicleImage y reglas de servicio. S8 detecta incumplimientos por escrituras directas en SQL. No atribuir esa garantía a un CHECK ordinario ni agregar triggers sin necesidad.

Operaciones atómicas:

- Alta inicial: ausencia de usuarios + inserción protegidas frente a concurrencia.
- Vehículo: alta con imágenes; modificación conjunta y reemplazo completo cuando cambia la galería. Bloqueo transaccional por vehículo para serializar edición/borrado; HOLDLOCK sobre la categoría al asignarla.
- Eliminación de vehículo: cascada de imágenes y desvinculación de consultas en la misma operación transaccional.
- Solicitud de recuperación: revocar pendiente anterior y crear nueva fila.
- Consumo: validar/consumir token, actualizar hash, incrementar tokenVersion y revocar pendientes.
- Cambio de correo: actualización, invalidación de JWT y revocación de recuperaciones.

El borrado de categoría depende también de la FK para resolver carreras con altas de vehículos. Los services coordinan la transacción; los repositories encapsulan Sequelize y el SQL parametrizado que sea necesario.

## 5. Scripts implementados

Archivos en `database/` en la raíz, según la instrucción posterior del usuario:

1. `001-create-database.sql`: creación explícita de base, conservando una existente.
2. `002-schema.sql`: tablas, restricciones e índices consistentes con modelos; rechaza reaplicación.
3. `003-seed.sql`: cuatro categorías, veinte vehículos, una imagen por vehículo e institucional, en transacción.

Los SELECT antes/después están en database/demo-verification.sql. `tests/sql/constraints.sql` verifica restricciones con rollback; `scripts/test-sql.js` compara columnas con modelos. Ambos exigen base separada TossiMotors_*test ya autorizada y precargada; el runner requiere nombre explícito. No ejecutarlos en TossiMotors: IDENTITY puede avanzar incluso con rollback. En la preparación final sólo se leyeron metadatos y datos existentes; las escrituras por repositorios siguen pendientes. Ver [instalación SQL](database-installation.md).

La collation de correo y categoría es Latin1_General_100_CI_AS. Los CHECK de enumeraciones usan comparación binaria para rechazar variantes en minúsculas. Los defaults temporales SQL usan UTC; Sequelize administra createdAt/updatedAt. DATE(3) del dialecto se serializa como DATETIMEOFFSET y la precisión física 3 la fija el script, comprobada por la prueba de metadatos.

El modelo Vehicle expone name virtual, valida imágenes al dar de alta y rechaza crear sin include images/transacción, así como bulkCreate. La regla está en services/vehicle-rules.js. Las escrituras SQL directas no garantizan un hijo: la precarga lo comprueba antes de COMMIT. VehicleRepository crea con include images dentro de la transacción administrada por VehicleService/UnitOfWork; los endpoints están implementados.

La precarga se realiza sobre una base nueva. Debe rechazar una ejecución que duplique vehículos y no borrar datos automáticamente. No precargar secretos ni cuentas que impidan demostrar E01. Mantener datos sintéticos de demostración distinguibles de las precargas.

## 6. SELECT de verificación

Las lecturas equivalentes de database/demo-verification.sql se ejecutaron durante la revisión integral mediante sqlcmd. Eso no acredita el ensayo de todas las escrituras HTTP antes/después. Sus parámetros deben cargarse como valores tipados desde los IDs obtenidos en Postman. No interpolar entradas en texto SQL. No mostrar passwordHash, tokenHash ni secretos.

| Parámetro | Tipo / uso |
|---|---|
| @userId | INT, usuario concreto. |
| @categoryId | INT nullable; NULL permite listado. |
| @vehicleId | INT nullable en S3; concreto en S4. |
| @queryId | INT nullable; concreto para verificar una eliminación o desvinculación. |
| @active | BIT nullable; 1 para categorías públicas, NULL para todas. |
| @publicOnly | BIT no nulo; 1 para catálogo público, 0 para administración. |
| @q | NVARCHAR acotado, nullable; búsqueda literal. |
| @status | NVARCHAR(10) nullable, con los estados válidos. |

### S1 - Usuarios, perfil y versión

```sql
SELECT id, name, surname, email, phone, role, active,
       tokenVersion, createdAt, updatedAt
FROM dbo.Users
WHERE id = @userId;
```

Altas: aparece la fila. Perfil: cambian los campos. Logout/reset: aumenta tokenVersion. El cambio de contraseña se verifica además con login anterior rechazado y nuevo aceptado, sin mostrar hashes.

### S2 - Categorías

```sql
SELECT id, name, description, active, createdAt, updatedAt
FROM dbo.Categories
WHERE (@categoryId IS NULL OR id = @categoryId)
  AND (@active IS NULL OR active = @active)
ORDER BY id;
```

Borrado exitoso: cero filas para el ID. Borrado rechazado: mismos valores y relaciones.

### S3 - Vehículos, búsqueda y visibilidad

```sql
SELECT v.id,
       CONCAT(v.brand, N' ', v.model,
              CASE WHEN v.version IS NULL
                   THEN N'' ELSE N' ' + v.version END) AS name,
       v.categoryId, c.active AS categoryActive,
       v.brand, v.model, v.version, v.year, v.[condition],
       v.price, v.description, v.fuelType, v.transmission,
       v.mileage, v.active, v.available, v.featured,
       v.createdAt, v.updatedAt
FROM dbo.Vehicles AS v
JOIN dbo.Categories AS c ON c.id = v.categoryId
WHERE (@vehicleId IS NULL OR v.id = @vehicleId)
  AND (@categoryId IS NULL OR v.categoryId = @categoryId)
  AND (@publicOnly = 0 OR (v.active = 1 AND c.active = 1))
  AND (
      @q IS NULL OR
      CHARINDEX(@q, CONCAT(v.brand, N' ', v.model,
          CASE WHEN v.version IS NULL THEN N'' ELSE N' ' + v.version END)) > 0 OR
      CHARINDEX(@q, v.brand) > 0 OR CHARINDEX(@q, v.model) > 0 OR
      CHARINDEX(@q, v.version) > 0 OR CHARINDEX(@q, v.description) > 0
  )
ORDER BY v.id;
```

La API aplica estas reglas de búsqueda y visibilidad. Al usar condition/available/active, agregar a S3 los predicados equivalentes con parámetros tipados (active sólo ADMIN). Al comparar una página, usar el mismo orden permitido, desempate por id y tramo; S3 completo permite comprobar el total filtrado. available=false no oculta por sí solo.

### S4 - Imágenes

```sql
SELECT id, vehicleId, imageUrl, imageType, displayOrder,
       createdAt, updatedAt
FROM dbo.VehicleImages
WHERE vehicleId = @vehicleId
ORDER BY displayOrder;
```

Crear/reemplazar: todas las imágenes persistidas con órdenes 0..n-1; sólo orden 0 es principal. Borrar vehículo: cero imágenes para ese vehicleId.

### S5 - Consultas

```sql
SELECT id, vehicleId, name, email, phone, subject, message,
       status, createdAt, updatedAt
FROM dbo.Queries
WHERE (@queryId IS NULL OR id = @queryId)
  AND (@status IS NULL OR status = @status)
ORDER BY createdAt DESC, id DESC;
```

Después de borrar vehículo, buscar por queryId: la consulta debe seguir existiendo con vehicleId NULL. Un GET no cambia status ni updatedAt.

### S6 - Información institucional

```sql
SELECT id, businessName, description, address, phone, email,
       whatsapp, instagram, openingHours, createdAt, updatedAt
FROM dbo.BusinessInfo
WHERE id = 1;
```

### S7 - Recuperación sin secretos

```sql
SELECT id, userId, createdAt, expiresAt, usedAt, revokedAt,
       CASE
           WHEN usedAt IS NOT NULL THEN 'USED'
           WHEN revokedAt IS NOT NULL THEN 'REVOKED'
           WHEN expiresAt <= SYSDATETIMEOFFSET() THEN 'EXPIRED'
           ELSE 'PENDING'
       END AS verificationState
FROM dbo.PasswordResetTokens
WHERE userId = @userId
ORDER BY id DESC;
```

Solicitar: pendiente nuevo y anterior revocado cuando corresponda. Consumir: usedAt informado. Token inválido/reutilizado: ninguna nueva modificación. Cambiar correo: pendientes revocados. La recepción del correo se verifica por separado.

### S8 - Precargas e integridad

```sql
SELECT COUNT(*) AS vehicleCount
FROM dbo.Vehicles;

SELECT COUNT(*) AS vehiclesWithoutImage
FROM dbo.Vehicles AS v
WHERE NOT EXISTS (
    SELECT 1
    FROM dbo.VehicleImages AS i
    WHERE i.vehicleId = v.id
);

SELECT COUNT(*) AS vehiclesWithoutCategory
FROM dbo.Vehicles AS v
LEFT JOIN dbo.Categories AS c ON c.id = v.categoryId
WHERE c.id IS NULL;

SELECT COUNT(*) AS queriesWithBrokenReference
FROM dbo.Queries AS q
LEFT JOIN dbo.Vehicles AS v ON v.id = q.vehicleId
WHERE q.vehicleId IS NOT NULL AND v.id IS NULL;
```

Esperado al iniciar y finalizar: al menos veinte vehículos y cero inconsistencias. Una consulta sin vehículo es válida; sólo una FK no nula sin padre sería inconsistente.

## 7. Verificación y cambios futuros

Cada cambio de esquema debe actualizar este diccionario, DDL, modelos, asociaciones, fixtures, SELECT y pruebas relacionadas. Conservar nombres/types/defaults/nullabilidad equivalentes; verificar contra SQL Server real, sin asumir que el mapeo por defecto del dialecto genera el tipo físico esperado.

Las correcciones de UML y la moneda pendiente están registradas en [source-map.md](source-map.md). Los campos aquí aprobados son el contrato local de implementación.
