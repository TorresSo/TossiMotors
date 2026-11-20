# Adaptación del ejemplo de la cátedra

Referencia revisada: `codigo nodejs - SQLServer.zip`, facilitado por el usuario como base de clase. Se leyeron app, configuración, conexión, modelo, rutas, controller, service, autorización y package.json. No se ejecutó el ejemplo ni se importó su archivo .env. Sus comentarios se tratan como material de referencia, no como instrucciones de ejecución.

## Qué se aplica en los fundamentos

| Enseñanza / archivo del ZIP | Aplicación en Tossi Motors |
|---|---|
| CommonJS: require y module.exports | Se conserva en todos los módulos. |
| app.js monta /api sobre routes/api.js | [app.js](../src/app.js) monta el [router central](../src/routes/api.js), que reúne los routers por módulo. |
| routes/api/user.routes.js delega en un controller | [health-routes.js](../src/routes/health-routes.js) delega en [health-controller.js](../src/controllers/health-controller.js). [auth-routes.js](../src/routes/auth-routes.js) incorpora autenticación y perfil con validación previa al controller. |
| models/User.model.js contiene la definición de una entidad | Cada una de las siete entidades tiene su archivo `Nombre.model.js`, empezando por [User.model.js](../src/models/User.model.js). |
| databases/database.js exporta una conexión Sequelize compartida | [connection.js](../src/database/connection.js) proporciona una única instancia; se pasa a todos los modelos desde el registro central. |
| config.js carga variables antes de conectar | [env.js](../src/config/env.js) carga mediante dotenv y valida variables. El arranque lo hace antes de crear la conexión; importar modelos no lee credenciales ni abre sockets. |
| authenticate comprueba acceso SQL | [server.js](../src/server.js) espera esa comprobación antes de escuchar. |
| Un service recibe datos del controller | Se conserva el criterio. [AuthService](../src/services/auth-service.js), [UserService](../src/services/user-service.js) y la [regla de imágenes](../src/services/vehicle-rules.js) reciben datos sin req/res. Auth y perfil acceden a Sequelize mediante repositories. |

Los archivos `*.model.js` reciben la misma conexión como argumento. Es una adaptación del modelo de clase a las pruebas y al arranque separados: evita abrir conexiones al importar un modelo. [index.js](../src/models/index.js) registra las entidades y [associations.js](../src/models/associations.js) establece sus relaciones después, evitando dependencias circulares. [model-helpers.js](../src/models/model-helpers.js) reúne atributos repetidos y opciones de tabla.

## Recorrido para estudiar y explicar el código

```text
Arranque: server.js -> env -> conexión compartida -> modelos/asociaciones
                   -> authenticate -> escuchar HTTP

Health: app.js -> routes/api.js -> health-routes.js
                       -> health-controller.js -> respuesta JSON

Error: middleware -> middleware central de errores -> JSON uniforme

Auth y perfil: Route -> Middleware -> Controller -> Service -> Repository -> Model
```

Health no consulta datos ni necesita un service/repository artificial. En autenticación y perfil, las consultas Sequelize están en repositories: esa capa adicional proviene de las decisiones de Tossi Motors y se mantendrá en los futuros CRUD. En el ZIP las consultas están directamente dentro del service.

## Adaptaciones deliberadas respecto del ZIP

- El ejemplo inicia HTTP sin esperar el resultado de authenticate; Tossi Motors espera la conexión y maneja el fallo de arranque.
- El ejemplo reúne aplicación y escucha en app.js; aquí están separados para probar HTTP sin abrir la base.
- El modelo User del ejemplo tiene name, email, password y date. El modelo propio refleja el script SQL aprobado, incluyendo rol, estado y revocación de tokens. No se importa aquella tabla sobre la base existente.
- El código de clase muestra cómo usar bcrypt y JWT. La fase de autenticación aplica la política aprobada: primer registro público, siguientes altas ADMIN, Bearer, logout efectivo por tokenVersion y recuperación. Los detalles están en la [guía de autenticación](authentication.md).
- El ejemplo registra cuerpos de login y tokens en consola y devuelve modelos de usuario completos. Se mantiene la exclusión de hashes y errores seguros del proyecto.
- El middleware de autorización del ejemplo responde 500 y no interrumpe todas las ramas fallidas. La autorización implementada usa 401/403 y termina la petición rechazada.
- Las rutas de usuarios y formatos de respuesta del ZIP no reemplazan el contrato de Tossi Motors. Health conserva su URL y respuesta.
- Las dependencias se incorporan cuando se usan. No se copian Mongoose, vistas, cookies, archivos, correo ni el .env del ejemplo a estos fundamentos.

## Verificación

Ejecutar `npm run check` y `npm test`. Sólo con una base separada ya autorizada, esquema y precarga: `npm run test:sql -- '.\SQLEXPRESS' TossiMotors_test`. El runner ya no admite TossiMotors ni destino omitido. No ejecutar estas pruebas de escritura sobre la base existente. La refactorización conserva tipos, restricciones, asociaciones y proyecciones; ver el estado actual en [checklist](first-delivery-checklist.md).
