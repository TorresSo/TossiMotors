# Endpoints de la primera entrega

La API implementa **31 operaciones: H01 y E01–E30**. Esta guía describe cómo invocarlas; el [contrato de API](api-contract.md) define las reglas completas y [data-model.md](data-model.md) contiene los SELECT S1–S8 para verificar persistencia. No hay endpoints independientes de imágenes: la galería se crea y reemplaza junto con el vehículo.

## Convenciones para ejecutar

- URL local predeterminada: `http://localhost:3000/api`. En Postman se guarda como `baseUrl`, incluido `/api` y sin barra final.
- Bodies JSON con `Content-Type: application/json`. Los campos no documentados, query strings inesperadas y PATCH vacíos se rechazan.
- ADMIN significa `Authorization: Bearer <token>` de un usuario existente, activo y con rol ADMIN. Login devuelve `data.accessToken`; vence en 3600 segundos. Logout invalida todos los JWT anteriores de la cuenta.
- POST de alta: 201; lecturas/PATCH: 200; DELETE/logout: 204 sin body; solicitud de recuperación: 202. Listados vacíos: 200.
- Errores: `{ "error": { "code": "...", "message": "...", "requestId": "..." } }`. También se envía `X-Request-Id`. La validación de consultas e institucional usa 400; los demás módulos usan 422. JSON mal formado produce 400 en cualquier módulo.
- Precios de entrada y salida: cadenas decimales con dos posiciones, por ejemplo `"12345678.90"`. IDs: enteros positivos; fechas: ISO 8601 UTC generadas por el servidor.

## Rutas disponibles

Todas las rutas de esta tabla incluyen el prefijo `/api`. Los códigos comunes 400/401/403/413/415/429/500/503 se detallan en el [contrato](api-contract.md#5-errores-uniformes).

| ID | Método | Ruta | Acceso | Entrada / respuesta principal |
|---|---|---|---|---|
| H01 | GET | `/api/health` | Público | Sin body ni query; 200 con `data.status=ok`. |
| E01 | POST | `/api/auth/register` | Público, sólo primera alta | Administrador; 201 con usuario seguro; 409 si ya existe cualquier usuario. |
| E02 | POST | `/api/auth/login` | Público | `email`, `password`; 200 con JWT y usuario; 401 inválidos. |
| E03 | POST | `/api/auth/logout` | ADMIN | Sin body; 204 e invalidación persistida del token. |
| E04 | POST | `/api/auth/forgot-password` | Público | `email`; 202 con mensaje genérico. |
| E05 | POST | `/api/auth/reset-password` | Público | `token`, `newPassword`; 200; token válido en formato pero inválido/vencido/usado: 400. |
| E06 | GET | `/api/users/me` | ADMIN | Perfil seguro del usuario del JWT, 200. |
| E07 | PATCH | `/api/users/me` | ADMIN | Perfil parcial; 200 y `reauthenticationRequired`; cambio de email exige `currentPassword`. |
| E08 | GET | `/api/categories` | Público | Array de categorías activas, 200; sin paginación. |
| E09 | GET | `/api/admin/categories` | ADMIN | Array de todas las categorías, 200; sin paginación. |
| E10 | POST | `/api/admin/categories` | ADMIN | Categoría; 201; nombre duplicado: 409. |
| E11 | PATCH | `/api/admin/categories/:id` | ADMIN | Categoría parcial; 200; inexistente: 404; duplicado: 409. |
| E12 | DELETE | `/api/admin/categories/:id` | ADMIN | 204; inexistente: 404; con vehículos: 409. |
| E13 | GET | `/api/vehicles` | Público; JWT opcional | Catálogo filtrado y paginado, 200. JWT ADMIN permite ver inactivos. |
| E14 | GET | `/api/vehicles/:id` | Público; JWT opcional | Vehículo, categoría y galería, 200; oculto al visitante/inexistente: 404. |
| E15 | GET | `/api/admin/vehicles` | ADMIN | Catálogo completo filtrado y paginado, 200. |
| E16 | GET | `/api/admin/vehicles/:id` | ADMIN | Detalle administrativo, 200; inexistente: 404. |
| E17 | POST | `/api/vehicles` | ADMIN | Vehículo con imágenes; 201; categoría inactiva: 409; referencia inválida: 422. |
| E18 | PATCH | `/api/vehicles/:id` | ADMIN | Vehículo parcial y reemplazo opcional de galería; 200; inexistente: 404. |
| E19 | PATCH | `/api/vehicles/:id/active` | ADMIN | `{ "active": false }`; 200; inexistente: 404. |
| E20 | PATCH | `/api/vehicles/:id/availability` | ADMIN | `{ "available": false }`; 200; inexistente: 404. |
| E21 | DELETE | `/api/vehicles/:id` | ADMIN | 204; imágenes eliminadas y consultas conservadas con vínculo NULL; inexistente: 404. |
| E22 | GET | `/api/business` | Público | Institucional, 200; no creado: 404. |
| E23 | POST | `/api/admin/business` | ADMIN | Institucional; 201; ya existe: 409. |
| E24 | PATCH | `/api/admin/business` | ADMIN | Institucional parcial; 200; no existe: 404. |
| E25 | POST | `/api/queries` | Público | Consulta; 201 con `id`, `status=PENDING`, `createdAt`; vehículo no consultable: 400. |
| E26 | GET | `/api/queries` | ADMIN | Listado de consultas filtrado y paginado, 200. |
| E27 | GET | `/api/queries/:id` | ADMIN | Detalle de consulta, 200; inexistente: 404. |
| E28 | PATCH | `/api/queries/:id/status` | ADMIN | `{ "status": "READ" }`; 200; inexistente: 404. |
| E29 | DELETE | `/api/queries/:id` | ADMIN | 204; inexistente: 404. |
| E30 | POST | `/api/admin/users` | ADMIN | Administrador adicional; 201; correo duplicado: 409. |

Un JWT enviado pero inválido produce 401 también en E13/E14. La visibilidad pública exige vehículo y categoría activos; `available=false` no lo oculta. No existen escrituras bajo `/admin/vehicles`, `/business-info`, `/admin/queries`, aliases de recuperación ni rutas PUT.

## Bodies y ejemplos

Las contraseñas de los ejemplos son variables locales, nunca credenciales incluidas en la entrega. Para los formatos completos de respuesta, abrir los ejemplos guardados en cada solicitud de la [colección JSON](../postman/TossiMotors.postman_collection.json). Los IDs, fechas y datos de esos ejemplos son sintéticos; no acreditan una ejecución contra SQL Server.

### Administrador y perfil

E01/E30:

```json
{
  "name": "Demo",
  "surname": "Administrador",
  "email": "admin@example.test",
  "phone": "+54 11 1234 5678",
  "password": "{{adminPassword}}"
}
```

No admite `role`, `active`, `tokenVersion`, `passwordHash`, IDs ni fechas. La contraseña exige al menos 12 caracteres, algún carácter no blanco y como máximo 72 bytes UTF-8. E30 usa `additionalAdminEmail` y `additionalAdminPassword` en la colección.

E02: `{ "email": "{{adminEmail}}", "password": "{{adminPassword}}" }`. Devuelve `data.accessToken`, `data.tokenType="Bearer"`, `data.expiresIn=3600` y `data.user` sin hash ni versión del token.

E07 acepta un subconjunto no vacío de `name`, `surname`, `email`, `phone`. Ejemplo: `{ "phone": "+54 11 5555 0000" }`. Para cambiar el correo: `{ "email": "nuevo@example.test", "currentPassword": "{{adminPassword}}" }`; si cambia, `data.reauthenticationRequired=true` obliga a un nuevo login.

E04: `{ "email": "{{adminEmail}}" }`. E05: `{ "token": "{{resetToken}}", "newPassword": "{{newPassword}}" }`. El token de recuperación tiene 64 caracteres hexadecimales en minúsculas, se obtiene por el correo de pruebas y se consume una vez. HTTP 202 por sí solo no demuestra entrega de correo.

### Categorías

E10: `{ "name": "Sedán demo", "description": "Categoría de prueba", "active": true }`. Sólo `name` es obligatorio; `description` admite NULL y `active` es true por defecto. E11 admite cualquiera de esos campos, con al menos uno presente. Nombre: 1..80 caracteres; descripción presente: 1..500. El nombre se compara sin distinguir mayúsculas.

### Vehículos e imágenes

E17:

```json
{
  "categoryId": 1,
  "brand": "Tossi",
  "model": "Demo",
  "version": "Base",
  "year": 2026,
  "condition": "USED",
  "price": "12345678.90",
  "description": "Vehículo de demostración",
  "fuelType": "Nafta",
  "transmission": "Manual",
  "mileage": 12000,
  "images": [
    { "imageUrl": "https://example.test/front.jpg" },
    { "imageUrl": "https://example.test/back.jpg" }
  ]
}
```

Reemplazar `categoryId` por una categoría activa real. `version` es opcional/nullable; `mileage` predetermina 0; `active` y `available` predeterminan true. `condition` acepta `ZERO_KM` o `USED`. `name` se deriva de marca/modelo/versión y `featured` no es editable. Las URLs `example.test` ilustran el formato; no contienen fotografías descargables y el backend no las descarga ni valida su contenido.

E18: `{ "price": "12345000.00", "images": [{ "imageUrl": "https://example.test/updated.jpg" }] }`. Omitir `images` conserva la galería; enviarlo reemplaza el conjunto completo (1..50 imágenes). La primera queda como principal, con `displayOrder=0` y `imageType=PHOTO`; esos campos y los IDs son generados. `active` y `available` se cambian exclusivamente mediante E19/E20.

E13/E15 admiten `q`, `categoryId`, `condition`, `available`, `page`, `limit`, `sortBy`, `sortOrder`; `active` sólo para ADMIN. Ejemplo:

```text
GET /api/vehicles?q=Demo&categoryId=1&condition=USED&available=true&page=1&limit=10&sortBy=price&sortOrder=desc
```

`page` predetermina 1; `limit`, 20 (máximo 100). `sortBy`: `id`, `price`, `year`, `mileage`, `brand`, `model`, `createdAt`; `sortOrder`: `asc`/`desc`; predeterminado `id asc`, con desempate por ID ascendente. `q` busca texto literal en nombre, marca, modelo, versión y descripción. Devuelve `{ "data": [], "meta": { "page": 1, "limit": 10, "total": 0 } }` cuando no hay coincidencias.

### Información institucional

E23:

```json
{
  "businessName": "Tossi Motors",
  "description": "Concesionaria de demostración",
  "address": "Dirección Demo 123",
  "phone": "+54 11 1234 5678",
  "email": "contacto@example.test",
  "openingHours": "Lunes a viernes de 9 a 18",
  "instagram": null,
  "whatsapp": null
}
```

Los primeros seis campos son obligatorios; `instagram` y `whatsapp` son opcionales/nullable. E24 acepta un subconjunto no vacío, por ejemplo `{ "phone": "+54 11 5555 0000" }`. El seed ya crea el único registro: E23 responderá 409 y corresponde usar E24. No borrar el registro para ensayar un 201; ese caso requiere una base de pruebas separada, ya autorizada, sin precarga.

### Consultas

E25:

```json
{
  "name": "Visitante Demo",
  "email": "visitante@example.test",
  "phone": null,
  "subject": "Consulta por vehículo",
  "message": "Quisiera coordinar una visita.",
  "vehicleId": 1
}
```

`phone` y `vehicleId` pueden omitirse o ser NULL; el vehículo indicado debe ser visible públicamente. No admite `status`: el servidor fija PENDING. Respuesta de ejemplo:

```json
{
  "data": {
    "id": 1,
    "status": "PENDING",
    "createdAt": "2026-09-24T12:00:00.000Z"
  }
}
```

E26: `GET /api/queries?status=PENDING&page=1&limit=20&sortBy=createdAt&sortOrder=desc`. Los estados son `PENDING`, `READ`, `ANSWERED`; `sortBy` acepta `id`, `createdAt`, `updatedAt`. Predeterminado `createdAt desc`, desempate por ID descendente. La paginación tiene los mismos límites que vehículos. E27 no marca READ; E28 cambia explícitamente el estado y no envía correos al marcar ANSWERED.

## Uso de Postman

1. Importar [TossiMotors.postman_collection.json](../postman/TossiMotors.postman_collection.json) y [TossiMotors.local.postman_environment.json](../postman/TossiMotors.local.postman_environment.json). Estos JSON son los entregables importables canónicos; los YAML del workspace no sustituyen sus ejemplos guardados.
2. Seleccionar el environment e ingresar localmente `adminEmail` y `adminPassword`. El recorrido completo escribe datos: confirmar que `baseUrl` apunta a una base separada ya autorizada. En esta revisión no hay una disponible; el usuario limitó SQL a lecturas y el recorrido real queda pendiente.
3. En instalación nueva sin usuarios, habilitar `runInitialRegistration=true`. El script vuelve a false luego del alta. Con la precarga SQL, mantener `runBusinessCreate=false` porque BusinessInfo ya existe.
4. Ejecutar carpetas 00–08 en orden. H01 crea `runId`; E02 guarda automáticamente el token y las altas guardan IDs. Hay 52 solicitudes en total: con los flags predeterminados ejecuta 47 y omite 5; con registro inicial habilitado sobre la base precargada ejecuta 48 y omite 4.
5. La colección crea y borra una categoría, un vehículo y dos consultas temporales; verifica imágenes, errores, visibilidad, SET NULL y revocación de JWT. Envía el teléfono actual en E07/E24; para demostrar cambios visibles, editar el valor local y cotejar SELECT antes/después. El recorrido no es de sólo lectura: logout invalida sesiones anteriores de esa cuenta y PATCH puede actualizar fechas.
6. E30 está deshabilitado por defecto: habilitar `runAdditionalAdmin=true` sólo cuando se quiera crear otro administrador. Ese usuario permanece, ya que esta entrega no tiene una ruta de borrado de administradores.
7. Ejecutar E04/E05 manualmente con correo de pruebas: habilitar su flag, obtener el token del correo y configurar `resetToken`/`newPassword`. Después de E05, actualizar `adminPassword` localmente y ejecutar login nuevamente. No basta con habilitar ambos flags en un Runner sin obtener el token entre solicitudes.
8. Para la evidencia de SQL, ejecutar por solicitud y usar [demo-verification.sql](../database/demo-verification.sql) con los IDs del environment, antes y después. Si un HTTP inesperado detiene el Runner, revisar los IDs y completar manualmente la limpieza sólo de los registros de esa ejecución; no reiniciar H01 antes de anotarlos porque limpia esas variables.
9. Antes de exportar o compartir, vaciar contraseñas, `token`, `previousAccessToken` y `resetToken`. El environment entregado los deja vacíos; los ejemplos de login usan `{{token}}` como marcador.

### Variables del environment

| Variables | Uso |
|---|---|
| `baseUrl` | URL con prefijo `/api`; predeterminada `http://localhost:3000/api`. |
| `adminEmail`, `adminPassword` | Credenciales configuradas sólo localmente. |
| `token`, `previousAccessToken` | JWT actual guardado por login y JWT anterior usado para probar logout. |
| `userId`, `categoryId`, `vehicleId`, `queryId`, `generalQueryId` | IDs guardados por las respuestas; nunca suponer IDs del seed. |
| `runId` | Identificador sintético por recorrido generado por H01. |
| `profilePhone`, `businessPhone` | Teléfonos leídos para los ejemplos de PATCH. |
| `additionalAdminEmail`, `additionalAdminPassword`, `additionalUserId` | Alta administrativa opcional E30. |
| `resetToken`, `newPassword` | Recuperación manual mediante correo de pruebas. |
| `runInitialRegistration`, `runAdditionalAdmin`, `runBusinessCreate`, `runForgotPassword`, `runResetPassword` | Flags de ejecución: todos comienzan en `false`. |

## Qué comprueban las pruebas de esta colección

```powershell
npm test -- --runTestsByPath tests/postman.test.js
```

La prueba compara todas las rutas reales con la colección y esta tabla, revisa variables/ejemplos y ejecuta las solicitudes y scripts contra Express, validadores, controllers y services con repositorios sustitutos. Comprueba dos recorridos: con usuario/institucional existentes y con ambos vacíos. **No ejecuta el sandbox de Postman, SQL Server ni SMTP real**. La demostración persistida y los resultados completos se registran en [first-delivery-checklist.md](first-delivery-checklist.md).
