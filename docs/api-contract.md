# Contrato de API de Tossi Motors

## Estado y alcance

Contrato de treinta operaciones de negocio más salud. H01 y E01–E30 están implementados, incluidas categorías E08–E12 completadas durante la revisión integral solicitada. Reglas: [backend-plan.md](backend-plan.md). Tablas y SELECT S1–S8: [data-model.md](data-model.md). Evidencia y límites de pruebas: [traceability.md](traceability.md). Guías: [authentication.md](authentication.md) y [vehicles.md](vehicles.md).

### H01 — GET /api/health (implementado)

Acceso público, sin body ni parámetros; entradas adicionales producen 422. Respuesta 200: `{ "data": { "status": "ok", "service": "tossi-motors-api" } }`. Expresa que el proceso HTTP responde; no consulta la base en cada llamada. El arranque valida la conexión antes de escuchar. Las respuestas incorporan X-Request-Id; errores también lo incluyen como error.requestId. H01 no altera la numeración E01–E30. Pruebas actuales: tests/health.test.js.

## 1. Convenciones HTTP

- Todas las URLs de las matrices son relativas al prefijo `/api`.
- JSON como entrada y salida; Content-Type application/json cuando hay body.
- Acceso ADMIN: Authorization: Bearer con JWT válido, usuario existente/activo, versión vigente y rol ADMIN.
- Autenticar/autorizar antes de buscar recursos privados. Un ID inexistente no elude autenticación.
- Recursos: respuesta con `data`. Listados: `data` como array y `meta` con page, limit y total donde hay paginación.
- P = page entero >=1, predeterminado 1; limit entero 1..100, predeterminado 20.
- Listados vacíos responden 200, no 404.
- Vehicles ordena por id ascendente por defecto y admite ordenamiento acotado; Categories por id ascendente; Queries por createdAt descendente e id descendente.
- GET y login no modifican datos de negocio ni fechas de actualización.
- POST de alta responde 201; PATCH responde 200; DELETE y logout responden 204 sin body.
- PATCH recibe un subconjunto no vacío de campos editables. Omisiones conservan valores; NULL sólo para campos opcionales.
- IDs y fechas los genera el servidor. Fechas serializadas en ISO 8601 UTC.
- Precio recibido y devuelto como cadena decimal canónica de dos posiciones, por ejemplo `32500000.00`, para precisar el contrato sin depender del formato de JSON numérico. Debe validarse rango DECIMAL(12,2) y comprobarse ida/vuelta sin alteraciones.
- No aceptar propiedades inesperadas ni devolver modelos completos sin proyección explícita.

La normalización de precio a cadena, la proyección de respuestas y los detalles de PATCH concretan el plan aprobado sin agregar funciones comerciales.

## 2. Contratos de body

| Código | Campos en alta | Campos opcionales / observaciones |
|---|---|---|
| B1 Administrador | name, surname, email, phone, password | No acepta role, active, tokenVersion, passwordHash, id ni fechas. |
| B2 Perfil | Al menos uno de name, surname, email, phone | currentPassword requerido si cambia email normalizado; no se almacena. Ningún campo personal requerido admite NULL. |
| B3 Categoría | name | description opcional/nullable; active opcional, predeterminado true. |
| B4 Vehículo | categoryId, brand, model, year, condition, price, description, fuelType, transmission, images | images es un array de 1..50 objetos con imageUrl HTTPS absoluta (prefijo https://), sin credenciales; la primera es principal. Formas abreviadas como https:dominio se rechazan con 422. version opcional/nullable; mileage opcional, inicial 0. En alta active/available son opcionales, inicial true. No acepta name derivado ni featured. |
| B5 Institucional | businessName, description, address, phone, email, openingHours | whatsapp e instagram opcionales/nullable. No acepta id ni fechas. |
| B6 Consulta | name, email, subject, message | phone y vehicleId opcionales/nullable. No acepta status ni fechas. |

En E18 los campos de B4 son parciales, excluyendo active/available (usan E19/E20). Si se omite images conserva la galería; si aparece reemplaza el conjunto completo en la misma transacción que el vehículo. No admite array vacío. En E11/E24 también se utiliza el subconjunto no vacío del body correspondiente.

Tipos, longitudes, enumeraciones y nullabilidad: [diccionario](data-model.md). La condición sólo acepta ZERO_KM/USED; los booleanos deben ser booleanos JSON. Para categoryId/vehicleId y parámetros id se exigen enteros positivos.

## 3. Respuestas y proyecciones

| Respuesta | Contenido |
|---|---|
| Usuario/perfil | id, name, surname, email, phone, role, active y fechas. Nunca passwordHash. tokenVersion se verifica por SQL, no se expone como campo de perfil. |
| Login | data.accessToken, data.tokenType=Bearer, data.expiresIn en segundos y data.user con proyección segura. |
| Cambio de perfil | data con campos públicos del perfil y data.reauthenticationRequired. True cuando el cambio de correo invalida JWT. |
| Vehículo | Atributos de negocio, name derivado, categoryId y category con id/name/active; images ordenadas por displayOrder/id. Cada imagen expone id, vehicleId, imageUrl, imageType, displayOrder, isPrimary derivado y fechas. |
| Categoría | id, name, description, active y fechas. |
| Institucional | Campos de BusinessInfo y fechas. |
| Alta pública de consulta | id, status y createdAt. No devuelve innecesariamente el mensaje ni datos del remitente. |
| Consulta administrativa | Campos de Query; vehículo asociado cuando siga existiendo. |
| Solicitud de recuperación | Mensaje genérico: si corresponde, se enviarán instrucciones. No revela existencia ni token. |
| Restablecimiento | Confirmación de operación, sin JWT automático ni token de recuperación. |

## 4. Matriz de endpoints

Los códigos específicos de cada fila se complementan con los errores comunes de la sección 5. La validación produce 400 en E22–E29 por el pedido de fases 8/9; los demás módulos conservan 422; toda ruta ADMIN puede producir 401/403. S1–S8 son SELECT definidos en [data-model.md](data-model.md), con criterios de antes/después.

### Autenticación, perfil y administradores

| ID | Método | URL | Acceso | Parámetros | Body | Respuesta / códigos específicos | Tabla y verificación |
|---|---|---|---|---|---|---|---|
| E01 | POST | /auth/register | Público, sólo primer administrador | — | B1 | Usuario seguro, 201; ya inicializado o email duplicado, 409 | INSERT Users; S1 por ID retornado. |
| E02 | POST | /auth/login | Público | — | email, password | JWT y usuario, 200; credenciales inválidas, 401 | Lectura Users; S1 sin cambios. |
| E03 | POST | /auth/logout | ADMIN | Usuario del JWT | — | 204; JWT anteriores dejan de funcionar | UPDATE Users.tokenVersion; S1 antes/después. |
| E04 | POST | /auth/forgot-password | Público | — | email | 202 genérico exista o no la cuenta | Revocar pendiente e INSERT PasswordResetTokens cuando corresponda; S7. |
| E05 | POST | /auth/reset-password | Público | — | token, newPassword | Confirmación, 200; token inválido/vencido/usado, 400 | UPDATE Users y PasswordResetTokens; S1+S7. |
| E06 | GET | /users/me | ADMIN | Usuario del JWT | — | Perfil, 200 | Lectura Users; S1 sin cambios. |
| E07 | PATCH | /users/me | ADMIN | Usuario del JWT | B2 | Perfil e indicador de reautenticación, 200; correo duplicado, 409; currentPassword incorrecto, 401 | UPDATE Users; si cambia correo, revocar tokens pendientes; S1+S7. |
| E30 | POST | /admin/users | ADMIN | — | B1 | Nuevo administrador, 201; correo duplicado, 409 | INSERT Users; S1 por nuevo ID. |

E01 sólo está disponible mientras no exista ningún usuario, y debe resistir altas concurrentes. E30 implementa la decisión explícita del usuario sobre altas posteriores. No se acepta rol en ninguno de los dos bodies.

E01 toma el bloqueo transaccional initial-admin antes de contar/insertar. Si existe cualquier usuario, responde 409 REGISTRATION_CLOSED incluso con JWT: los siguientes administradores se crean por E30, que exige JWT vigente y rol ADMIN. Email se normaliza con trim y minúsculas; la restricción SQL UNIQUE también impide duplicados concurrentes.

Por instrucción posterior del usuario, E04/E05 usan forgot-password/reset-password y E07 usa PATCH. Los nombres anteriores password-recovery/password-reset no se publican como aliases. Password/newPassword requieren 12 caracteres como mínimo, algún carácter no blanco y máximo 72 bytes UTF-8; no se truncan. Token de recuperación: 64 caracteres hexadecimales en minúsculas. Entradas mal formadas devuelven 422; un token bien formado pero inválido/vencido/usado devuelve 400. Los campos inesperados y query strings en estas rutas se rechazan.

E03 invalida todos los JWT anteriores de la cuenta. E04 no cambia la contraseña. E05 consume el token una sola vez y exige un nuevo login. El flujo completo y compensación de fallo SMTP están en [backend-plan.md](backend-plan.md).

JWT dura una hora, usa HS256 y verifica emisor/audiencia. Logout no es una simulación de borrado local: incrementa tokenVersion persistido; cada petición privada consulta y compara ese valor. Por eso esta autenticación usa estado de servidor, aunque no tenga tabla de sesiones. Invalida todas las sesiones anteriores de la cuenta al confirmar la transacción, no peticiones que ya pasaron sus comprobaciones. Las mutaciones sensibles revalidan dentro de la transacción. Detalles y límites: [logout](authentication.md#jwt-y-significado-exacto-de-logout).

Límites por IP/proceso: registro y E30 10/hora; login y reset 10/15 minutos; forgot 5/15 minutos; PATCH perfil 30/15 minutos. Superarlos devuelve 429 con Retry-After. Las rutas de autenticación/perfil usan Cache-Control: no-store.

### Categorías

| ID | Método | URL | Acceso | Parámetros | Body | Respuesta / códigos específicos | Tabla y verificación |
|---|---|---|---|---|---|---|---|
| E08 | GET | /categories | Público | — | — | Categorías activas, 200 | Lectura Categories; S2 con active=1. |
| E09 | GET | /admin/categories | ADMIN | — | — | Todas, 200 | Lectura Categories; S2 con active=NULL. |
| E10 | POST | /admin/categories | ADMIN | — | B3 | Categoría, 201; nombre duplicado, 409 | INSERT Categories; S2. |
| E11 | PATCH | /admin/categories/:id | ADMIN | id | B3 parcial | Categoría, 200; inexistente, 404; duplicado, 409 | UPDATE Categories; S2, y S3 para efecto de visibilidad. |
| E12 | DELETE | /admin/categories/:id | ADMIN | id | — | 204; inexistente, 404; con vehículos, 409 | DELETE Categories; S2 cero filas; S3 para asociaciones. |

E08–E12 implementados en la revisión integral. El nombre se recorta en los extremos y conserva mayúsculas; UNIQUE con collation CI rechaza duplicados sin distinguir mayúsculas. description admite NULL; textos presentes deben ser no vacíos y respetar 80/500 caracteres. active exige booleano JSON. Campos inesperados, PATCH vacío, IDs fuera de INT y query strings producen 422. Los listados no paginan y ordenan por id ascendente. E08 siempre devuelve sólo activas, incluso con JWT. E09–E12 exigen ADMIN. La FK resuelve carreras de borrado con creación de vehículos como 409.

Al desactivar una categoría se ocultan sus vehículos públicamente; Vehicle.active no cambia. Está prohibido crear/reasignar un vehículo a categoría inactiva. Conservar una asignación existente en un PATCH no es reasignarla.

### Vehículos

| ID | Método | URL | Acceso | Parámetros | Body | Respuesta / códigos específicos | Tabla y verificación |
|---|---|---|---|---|---|---|---|
| E13 | GET | /vehicles | Público; JWT opcional | q, categoryId, condition, available, P, sortBy, sortOrder; active sólo ADMIN | — | Listado visible; con ADMIN incluye inactivos, 200 incluso vacío | Lectura Vehicles/Categories/VehicleImages; S3 según identidad + S4. |
| E14 | GET | /vehicles/:id | Público; JWT opcional | id | — | Detalle, 200; inexistente u oculto al visitante, 404 | Lectura Vehicles/Categories/VehicleImages; S3 según identidad + S4. |
| E15 | GET | /admin/vehicles | ADMIN | Mismos filtros que E13 | — | Listado completo, 200; alias protegido de E13 | Lectura Vehicles y relaciones; S3 publicOnly=0 + S4. |
| E16 | GET | /admin/vehicles/:id | ADMIN | id | — | Detalle administrativo, 200; inexistente, 404 | Lectura Vehicles y relaciones; S3 publicOnly=0 + S4. |
| E17 | POST | /vehicles | ADMIN | — | B4 | Vehículo con imágenes, 201; categoría inactiva, 409; referencia inválida, 422 | INSERT Vehicles+VehicleImages atómico; S3+S4. |
| E18 | PATCH | /vehicles/:id | ADMIN | id | B4 parcial | Vehículo, 200; inexistente, 404; conflicto, 409; referencia inválida, 422 | UPDATE Vehicles y reemplazo de galería si se indica; S3+S4. |
| E19 | PATCH | /vehicles/:id/active | ADMIN | id | active booleano | Vehículo, 200; inexistente, 404 | UPDATE Vehicles.active; S3. |
| E20 | PATCH | /vehicles/:id/availability | ADMIN | id | available booleano | Vehículo, 200; inexistente, 404 | UPDATE Vehicles.available; S3. |
| E21 | DELETE | /vehicles/:id | ADMIN | id | — | 204; inexistente, 404 | DELETE Vehicles/imágenes y SET NULL en Queries.vehicleId; S3+S4+S5. |

- La solicitud posterior U9 reemplaza las rutas de escritura previstas bajo /admin/vehicles por /vehicles. No se publican aliases de escritura ni PUT; se usa PATCH. E15/E16 se conservan como lecturas protegidas.
- q tiene 1..200 caracteres y busca texto literal en nombre derivado, marca, modelo, versión y descripción; %, _ y [ no son comodines. Se aplica la collation de SQL Server.
- q, categoryId, condition (ZERO_KM/USED) y available (true/false) pueden combinarse. ADMIN puede filtrar active (true/false). Un categoryId inexistente en el listado devuelve un conjunto vacío.
- page predeterminado 1, limit 20 (máximo 100); offset máximo 2147483647. Total cuenta vehículos, no imágenes. sortBy admite id, price, year, mileage, brand, model, createdAt; sortOrder asc/desc. Desempate por id ascendente. Parámetros duplicados, desconocidos o inválidos producen 422.
- Sin JWT sólo se ve catálogo público; un JWT ADMIN válido permite activos/inactivos. Un token enviado pero inválido devuelve 401, sin degradar silenciosamente a visitante. Las lecturas /admin/vehicles exigen ADMIN. Cache-Control: no-store y Vary: Authorization evitan mezclar representaciones.
- active=true y categoría activa son necesarios para visibilidad pública; available=false no oculta por sí solo.
- E18 no cambia active, available ni featured. images reemplaza y ordena la galería completa: el servidor asigna displayOrder=0..n-1 e imageType=PHOTO; isPrimary es true sólo para orden 0. Esos campos no se aceptan como entrada. Los IDs de imágenes cambian al reemplazar el conjunto. La URL no se descarga ni se comprueba su contenido remoto.
- Para probar E21, guardar antes queryId de una consulta vinculada; S5 debe mostrarla luego con vehicleId NULL.

### Información institucional

| ID | Método | URL | Acceso | Parámetros | Body | Respuesta / códigos específicos | Tabla y verificación |
|---|---|---|---|---|---|---|---|
| E22 | GET | /business | Público | — | — | Información, 200; no creada, 404 | Lectura BusinessInfo; S6. |
| E23 | POST | /admin/business | ADMIN | — | B5 | Información, 201; ya existe, 409 | INSERT BusinessInfo con id=1; S6. |
| E24 | PATCH | /admin/business | ADMIN | — | B5 parcial | Información, 200; no existe, 404 | UPDATE BusinessInfo; S6. |

Implementado: se conserva el contrato aprobado GET /business y POST/PATCH /admin/business, conforme a la excepción explícita del pedido de fase 9. No se publica /business-info ni PUT, ni se hace upsert: POST crea (201 o 409 si ya existe), PATCH modifica parcialmente (200 o 404 si falta). Ambas escrituras comparten un bloqueo transaccional business-info; PK + CHECK id=1 impiden múltiples registros también en SQL. La precarga ya incluye BusinessInfo: usar PATCH sobre ella y una base exclusiva sin seed para probar creación.

B5 conserva email obligatorio y válido, junto con businessName, description, address, phone y openingHours. PATCH exige al menos un campo editable y conserva las omisiones. instagram y whatsapp admiten NULL; son textos de las longitudes del diccionario, sin imponer URL ni formato de teléfono nuevos. Se recortan espacios exteriores y el email se normaliza a minúsculas. Campos desconocidos, id/fechas, NULL obligatorio, query strings y bodies inválidos producen 400 VALIDATION_ERROR. GET no acepta body de datos ni query strings.

### Consultas

| ID | Método | URL | Acceso | Parámetros | Body | Respuesta / códigos específicos | Tabla y verificación |
|---|---|---|---|---|---|---|---|
| E25 | POST | /queries | Público | — | B6 | id, status=PENDING, createdAt; 201; vehículo no consultable, 400 | INSERT Queries; S5. |
| E26 | GET | /queries | ADMIN | status opcional, P, sortBy, sortOrder | — | Listado, 200 | Lectura Queries; S5 sin cambios. |
| E27 | GET | /queries/:id | ADMIN | id | — | Detalle, 200; inexistente, 404 | Lectura Queries; S5 sin cambios. |
| E28 | PATCH | /queries/:id/status | ADMIN | id | status | Consulta, 200; inexistente, 404 | UPDATE Queries.status; S5. |
| E29 | DELETE | /queries/:id | ADMIN | id | — | 204; inexistente, 404 | DELETE Queries; S5 cero filas. |

Implementado en fase 8: E26–E29 usan /queries según el pedido actual, sustituyendo las URLs administrativas previamente planificadas; no se agregan aliases. El acceso sigue siendo exclusivamente ADMIN. La validación de E25–E29 ahora responde 400 VALIDATION_ERROR, como solicita esta fase, sin cambiar los códigos de módulos terminados.

- E25 sólo acepta B6. status, id, fechas y cualquier campo desconocido se rechazan, aunque status sea PENDING. El service fija PENDING y los opcionales omitidos quedan NULL.
- Desde la etapa 03 del frontend, E25 incluye `error.details` para errores de campos conocidos: array de `{ field, message }` sin valores enviados. Puede identificar name, email, phone, subject, message o vehicleId. Cuerpos inesperados conservan un error general. Un vehículo oculto/inexistente identifica vehicleId con el mismo mensaje seguro en ambos casos. No cambian rutas, códigos ni esquema.
- Email válido, recortado y en minúsculas; textos requeridos no vacíos y longitudes del diccionario. phone y vehicleId admiten NULL; vehicleId JSON debe ser entero positivo INT.
- Se conserva la regla aprobada de vehículo públicamente consultable: activo y categoría activa; available=false permite consultas. Un ID inexistente u oculto produce el mismo 400. La validación del vínculo y el alta comparten transacción, bloqueo vehicle:id con el borrado y HOLDLOCK sobre vehículo/categoría.
- E26: page=1, limit=20 por defecto, máximo 100, offset máximo 2147483647. sortBy permite exclusivamente id, createdAt o updatedAt; sortOrder asc/desc, predeterminado createdAt desc; desempate por id DESC. status acepta exactamente PENDING/READ/ANSWERED. Duplicados, parámetros desconocidos y valores inválidos producen 400.
- E27–E29: id positivo INT; 404 si falta el recurso. E28 admite únicamente status y serializa cambios/borrado por query:id. GET/DELETE no aceptan campos de body; fuera de E26 no se aceptan query strings. Todas las respuestas usan Cache-Control: no-store.

No hay listado ni detalle público de consultas. Un GET administrativo no marca READ. Cambiar a ANSWERED registra estado; no envía un correo. Se permite cambiar a cualquiera de los tres estados sin secuencia adicional.

## 5. Errores uniformes

Respuesta de error con `error.code`, `error.message`, `error.details` cuando corresponde y `error.requestId`. Details contiene campo/motivo, no valores sensibles. El código estable permite pruebas sin depender del texto del mensaje.

| HTTP | Código orientativo | Uso |
|---|---|---|
| 400 | INVALID_JSON / INVALID_URL / INVALID_RESET_TOKEN / VALIDATION_ERROR | JSON mal formado o codificación inválida en parámetros de ruta; token de recuperación inválido, vencido o usado; validación de consultas e institucional (E22–E29). |
| 401 | UNAUTHENTICATED / INVALID_CREDENTIALS | JWT ausente/inválido/vencido/revocado; cuenta inactiva; credenciales incorrectas. |
| 403 | FORBIDDEN | Identidad válida sin permiso. |
| 404 | NOT_FOUND | Ruta/recurso inexistente; publicación oculta en acceso público. |
| 409 | CONFLICT | Correo/categoría duplicados, inicialización ya realizada, categoría ocupada/inactiva o singleton ya creado. |
| 413 | PAYLOAD_TOO_LARGE | Body supera el límite. |
| 415 | UNSUPPORTED_MEDIA_TYPE | Body con tipo de contenido no admitido. |
| 422 | VALIDATION_ERROR | Campos, tipos, referencias o enumeraciones inválidos en módulos anteriores a fases 8/9. |
| 429 | RATE_LIMITED | Límite de solicitudes superado. |
| 500 | INTERNAL_ERROR | Error inesperado, sin detalles internos. |
| 503 | DEPENDENCY_UNAVAILABLE | SQL Server u otra dependencia necesaria indisponible. |

Los subcódigos de conflicto podrán precisarse manteniendo este contrato de HTTP. Una falla de conexión durante autenticación corresponde a dependencia indisponible, no a contraseña inválida.

No existe un rol CLIENTE en el modelo de esta entrega. La denegación por rol se prueba en el middleware con una identidad controlada sin ampliar la enumeración de Users. Sin token o con token inválido, la respuesta es 401.

E04 mantiene 202 genérico ante cuenta inexistente o fallo de envío individual, conforme la estrategia de no revelar cuentas. Un error que impide procesar la solicitud, como indisponibilidad de SQL Server, sigue el manejo general seguro.

## 6. Validación del contrato

- Validar antes del controller y construir objetos permitidos explícitamente.
- Aplicar reglas de negocio en services y restricciones en SQL.
- Pruebas T01–T16 según [traceability.md](traceability.md).
- Verificar cada escritura con S1–S8 antes/después; entradas rechazadas no deben provocar cambios parciales.
- Comparar HTTP con datos persistidos, no sólo con lo que devuelve el mismo endpoint.
- Al modificar endpoints, actualizar esta matriz, colección Postman, pruebas y trazabilidad.

## 7. Extensiones excluidas

No se añaden endpoints para dashboard, destacados, filtros por marca/combustible/rango de precio, promociones, eliminación individual de imágenes, subida de archivos, 360°, administración general de usuarios ni cambio directo de contraseña desde perfil. U9 adelanta filtros de condición/disponibilidad y galería por URLs. E30 es únicamente el alta de administradores aprobada por el usuario; E05 completa la recuperación obligatoria.

## 8. Evidencia y demostración de fases 8/9

Pruebas: `tests/queries.test.js`, `tests/business-info.test.js` y `tests/contact-repositories.test.js` (HTTP/services con persistencia sustituida y SQL generado). Integración optativa: `npm run test:contact:sql`, con base exclusiva autorizada sin seed y credenciales; no instala ni altera el esquema. La colección [Postman](../postman/TossiMotors.postman_collection.json) incluye H01 y E01–E30; el [environment](../postman/TossiMotors.local.postman_environment.json) no contiene secretos; [demo-verification.sql](../database/demo-verification.sql) contiene sólo lecturas. Procedimiento y límites: [checklist](first-delivery-checklist.md).
