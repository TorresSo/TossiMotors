# Autenticación y perfil implementados

## Rutas

| Método | Ruta | Resultado |
|---|---|---|
| POST | /api/auth/register | Primer ADMIN: 201. Registro público cerrado: 409. |
| POST | /api/admin/users | ADMIN autenticado crea otro ADMIN: 201; email duplicado: 409. |
| POST | /api/auth/login | JWT y usuario seguro: 200; credenciales incorrectas/inactivo: 401. |
| POST | /api/auth/logout | Incrementa tokenVersion y responde 204 sin body. |
| POST | /api/auth/forgot-password | Solicita recuperación: 202 con mensaje genérico. |
| POST | /api/auth/reset-password | Restablece contraseña: 200; token inválido/vencido/usado: 400. |
| GET | /api/users/me | Perfil de la identidad autenticada: 200. |
| PATCH | /api/users/me | Actualización parcial: 200. |

Se adoptan `forgot-password` y `reset-password` por la solicitud posterior del usuario. Sustituyen los nombres inicialmente planificados `password-recovery` y `password-reset`; esas rutas anteriores no son aliases. PATCH es el método elegido para perfil. Los IDs E01–E07/E30 se conservan en el contrato.

## Registro y perfil

Body de registro/alta: name, surname, email, phone, password. Email se recorta y convierte a minúsculas, sin cambiar puntos o alias del proveedor. Nombre/apellido: 1–80 unidades UTF-16 después de recortar espacios; teléfono: 1–30 caracteres, al menos un dígito, permite dígitos, espacios, +, paréntesis, puntos y guiones. Password: al menos 12 caracteres Unicode, al menos un carácter no blanco y máximo 72 bytes UTF-8. No se recorta ni se trunca. Se aplica bcrypt asíncrono con coste 12.

El servidor asigna role=ADMIN. No se permiten role, active, tokenVersion ni otros campos inesperados. SQL mantiene la restricción UNIQUE de email como última garantía frente a concurrencia.

El registro público comprueba si existe cualquier usuario, incluso inactivo. La comprobación y el INSERT están dentro de una transacción que toma el bloqueo SQL `TossiMotors:initial-admin`. Así, las instancias del backend que usan este repositorio serializan el primer registro. Un segundo registro público responde 409 aunque envíe JWT; el alta posterior se hace por `/api/admin/users`. Esa ruta verifica ADMIN y vuelve a comprobar la versión del actor dentro de la transacción.

PATCH permite name, surname, email y phone. No acepta body vacío, null para campos requeridos ni cambio directo de contraseña. Si cambia email normalizado, currentPassword es obligatorio y debe ser correcto. Se actualiza email, se incrementa tokenVersion y se revocan recuperaciones pendientes en una transacción. La respuesta incluye `data.reauthenticationRequired=true`; los demás cambios conservan sesiones y devuelven false.

## JWT y significado exacto de logout

JWT firmado HS256, duración una hora, subject=id, tokenVersion, issuer, audience y jti. El secreto proviene de JWT_SECRET; no hay secreto predeterminado. La verificación permite únicamente HS256 y exige emisor, audiencia y expiración correctos. El header es `Authorization: Bearer <token>`; no se usan cookies de sesión.

**La autenticación no es completamente stateless:** aunque no hay tabla de sesiones ni lista de JWT individuales, cada solicitud privada consulta Users y compara el tokenVersion del JWT con el actual, además de active y role. Esto hace posible revocar efectivamente los tokens.

Logout incrementa tokenVersion de forma atómica. Después de confirmar esa transacción, los JWT emitidos con versiones anteriores de la cuenta dejan de autenticar. Esto cierra todas sus sesiones anteriores, no sólo el dispositivo que llama. Un nuevo login emite un JWT con la nueva versión. No se borran tokens del cliente remotamente; el cliente debe descartar su copia. Solicitudes que ya pasaron la autenticación podrían estar en curso; las mutaciones sensibles implementadas revalidan versión dentro de su transacción.

Cambio de email y restablecimiento también incrementan la versión. Un token firmado válido de un usuario inexistente/inactivo o de versión vieja recibe 401. Identidad válida sin rol ADMIN recibe 403.

## Recuperación y correo

`forgot-password` recibe email y devuelve siempre, para solicitudes válidas procesadas, el mismo 202 y mensaje: «Si corresponde, recibirás instrucciones para restablecer la contraseña». No indica si el email existe, si está inactivo o si el envío falló. No devuelve el token. Esto uniforma la respuesta, pero no promete latencia idéntica: el envío SMTP se espera y puede tardar distinto.

Para una cuenta activa se generan 32 bytes aleatorios representados como 64 caracteres hexadecimales. Sólo su SHA-256 se guarda en PasswordResetTokens. Vence en 20 minutos. Una nueva solicitud revoca la pendiente anterior, incluso vencida. El índice filtrado ya existente refuerza la unicidad del pendiente.

El correo incluye el token y cómo enviarlo con newPassword a `reset-password`, porque esta fase no incluye frontend. Se usa SMTP con TLS y destinatario tomado del email validado; no se usan URLs construidas desde el header Host. No se registran cuerpos, credenciales, hashes o tokens en logs.

Restablecimiento verifica token, vencimiento, revocación, uso previo y usuario activo. Consume el token, cambia passwordHash, incrementa tokenVersion y revoca otros pendientes en una sola transacción. Las mutaciones de cuenta usan el bloqueo `TossiMotors:user:<id>`: dos restablecimientos concurrentes no consumen el token dos veces. Se realiza además UPDATE condicionado a usedAt/revokedAt nulos. Un fallo revierte la operación completa.

SQL y SMTP no comparten una transacción. Si SMTP falla, se revoca sólo el token de esa solicitud y se registra el código genérico PASSWORD_RESET_DELIVERY_FAILED, sin datos personales. Se conserva 202. Si la base impide procesar o compensar, se utiliza el error seguro correspondiente; no se presenta una indisponibilidad de base como credenciales incorrectas.

Sin SMTP_HOST, la aplicación advierte al arrancar; la recuperación no entrega correo y revoca su token. Configurar SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_FROM y, si el servidor exige autenticación, SMTP_USER/SMTP_PASSWORD. STARTTLS es obligatorio cuando SMTP_SECURE=false. No hay transporte falso de producción ni token expuesto como alternativa.

## Capas y límites

- Routes aplican límites, authenticate/authorize y validaciones antes de llamar al controller.
- express-validator valida estructura, tipos, longitudes y campos permitidos. Los controllers reciben req.validated; servicios reciben datos e identidad sin req/res.
- AuthService y UserService contienen las reglas. Repositories son el acceso a Sequelize. UnitOfWork ejecuta transacciones y adquiere bloqueos parametrizados con sp_getapplock.
- Serializer de usuario usa lista explícita de campos públicos; no incluye passwordHash ni tokenVersion.
- Se conserva una conexión Sequelize compartida, sin sync ni cambios del DDL.

Límites por IP, en memoria y por proceso: registro/alta ADMIN 10 por hora; login y reset 10 por 15 minutos; forgot 5 por 15 minutos; PATCH de perfil 30 por 15 minutos. Respuesta uniforme 429 y Retry-After. Para despliegue de varios procesos se necesita un almacén compartido de límites; no se debe habilitar trust proxy sin conocer la infraestructura.

## Pruebas y estado del entorno

`npm test`: HTTP con Supertest, bcrypt/JWT reales y repositorios/correo sustitutos en tests/helpers/auth-fixture.js. Se verifica concurrencia lógica, rollback, validaciones, privacidad, permisos, revocación y recuperación. Estas pruebas no prueban el driver SQL ni entrega de correo real.

`npm run test:sql -- '.\SQLEXPRESS' TossiMotors_test`: restricciones y metadatos mediante sqlcmd/Windows, sólo con esa base separada ya autorizada, esquema y precarga. Sin nombre explícito de pruebas se rechaza antes de conectar.

`npm run test:auth:sql`: suite HTTP con los repositories reales y Sequelize. Requiere variables DB_* en el proceso, DB_NAME=TossiMotors_auth_test con el mismo esquema y sin usuarios iniciales. No acepta la base de demostración TossiMotors; sólo elimina filas con emails aleatorios creados por la propia prueba. Utiliza correo controlado. No crea logins ni cambia la configuración de SQL Server. Se debe instalar el esquema de 002-schema.sql en esa base de prueba ajustando su USE explícitamente.

En la preparación final existe .env local ignorado y db:check/arranque conectan por Sequelize; la instancia informa IsIntegratedSecurityOnly=0. No se cambiaron credenciales ni autenticación del servidor. El usuario confirmó que no existe una base separada autorizada: las integraciones de escritura permanecen omitidas. SMTP está sin configurar y falta comprobar recepción real. Estado y resultados vigentes en [checklist](first-delivery-checklist.md).

Referencias técnicas: [bloqueos transaccionales sp_getapplock](https://learn.microsoft.com/en-us/sql/relational-databases/system-stored-procedures/sp-getapplock-transact-sql), [verificación JWT](https://github.com/auth0/node-jsonwebtoken#jwtverifytoken-secretorpublickey-options-callback) y [datos validados de express-validator](https://express-validator.github.io/docs/api/matched-data/).
