# Entrega 2 · Etapa 03

Actualizado el 19/11/2026 (Argentina). Implementación iniciada el 16/11 y retomada por pedido del usuario. Se conservan Inicio, Nosotros, catálogo, ficha y cliente HTTP. El usuario eligió realizar manualmente el acceso ADMIN con su cuenta y la verificación en navegador/dos ventanas/móvil. No se declara cerrado ese recorrido visual.

## Implementado

- `/contacto` y `/vehiculos/:id` reutilizan QueryForm. Nombre, email, asunto y mensaje obligatorios; teléfono opcional. La ficha aporta su ID de API. No se envía status. Se validan formatos y longitudes antes del envío; los errores del servidor se asocian por campo; el texto se conserva ante fallo. Un bloqueo inmediato impide dos envíos concurrentes. Sólo un 201 de E25 habilita el mensaje de éxito y el ID recibido.
- `/ingresar` consume E02. `/admin/consultas` y `/admin/consultas/:id` son rutas privadas y consumen E26/E27 con Bearer. El listado pagina en el servidor. Abrir detalle sólo hace GET: no marca READ. La navegación ofrece únicamente pantallas implementadas.
- La sesión se conserva en sessionStorage por pestaña para soportar recarga; contiene token, rol y vencimiento, nunca contraseña ni datos de consultas. Los datos privados no se guardan allí. React impide montar la bandeja sin sesión; Express sigue verificando JWT y rol ADMIN. Una respuesta 401/403 limpia la sesión y retira la vista privada. El vencimiento local también la limpia.
- Cerrar sesión llama a E03 y espera 204. Si falla por red/servidor conserva la sesión para permitir reintento; no anuncia falsamente una revocación. Si el servidor ya responde 401/403 se elimina la sesión local. El backend invalida los JWT anteriores mediante tokenVersion.
- E01 **no se agregó al frontend** porque la base de ensayo ya tiene un administrador activo. No se borró ni reemplazó esa cuenta, ni se abrió el registro público. Registro inicial y altas posteriores quedan para su etapa cuando corresponda.
- Ajuste mínimo backend: E25 devuelve detalles `{ field, message }` sin valores sensibles. Se mantiene Route → Middleware → Controller → Service → Repository → Model y el middleware central de errores. Rutas, códigos HTTP y esquema no cambiaron. Ver [contrato](api-contract.md).
- Configuración de Jest acotada a `tests/` del backend: no intenta ejecutar las pruebas ESM/JSX del proyecto frontend.

Referencias de diseño: [láminas y análisis](segunda-presentacion.md), especialmente ficha, acceso y contacto/estados. Se aplicaron estilos compartidos a formularios, errores, confirmación, bandeja y detalle; la inspección visual sigue pendiente. No se implementaron edición de estado, borrado, alta de administradores ni pantallas de recuperación de etapa 04.

## Evidencia del 19/11

| Requisito / acción | Resultado y alcance |
|---|---|
| RF-05/06, E13: elegir vehículo | GET real por proxy encuentra Toyota Yaris XS, vehicleId=17. Búsqueda por su nombre y categoría devuelve ese ID. |
| RF-08, E25: enviar consulta | POST real devolvió **201**, id=**5**, estado **PENDING**. Asunto: `Etapa03-20261119-primer-recorrido`. |
| S5: comprobar persistencia | SELECT original S5, conectado a `TossiMotors_tpo_test` y filtrado por ID 5, confirma vehicleId=17, asunto y estado. La fila se dejó para la demostración. |
| Validación backend | POST con email inválido devolvió 400 con details.email; no creó una fila. |
| RF-29/30: impedir acceso anónimo | GET `/api/queries` y `/api/queries/5` sin sesión devolvieron 401. S5 antes/después conservó estado y fechas. Esto no sustituye abrir el detalle como ADMIN real. |
| RF-10/11, E02/E03: acceso y logout | Verificados con dobles en pruebas React y backend. El usuario optó por hacer el tramo con cuenta real manualmente; el archivo local de credenciales quedó vacío. No se simuló un JWT de esa cuenta. |
| RF-29/30, E26/E27: listado/detalle ADMIN | Pruebas React con API sustituida verifican navegación, recarga y detalle sólo GET. Pruebas backend verifican permisos y conservación de estado/fechas. Lectura real autenticada pendiente manual. |
| E04: solicitud de recuperación | POST real para el único ADMIN activo existente devolvió **202**. SMTP_HOST ausente; no hay transporte SMTP configurado. El nuevo registro de recuperación quedó revocado tras fallar la entrega; no se leyó ni expuso su token. Recepción **no acreditada**. |
| Móvil y dos ventanas | Pendiente manual por decisión explícita del usuario. No se probó en celular físico ni navegador emulado. Tests jsdom no verifican CSS ni tamaño 390×844. |

Destino efectivo: se levantó el proceso API con `$env:DB_NAME='TossiMotors_tpo_test'`; Vite reenvía `/api` a ese proceso en 3000. Conexión compartida comprobada por `DB_NAME()`. Antes: 1 usuario, 21 vehículos, 22 imágenes, 0 consultas. Después: mismos usuarios/vehículos/imágenes y 1 consulta (ID 5). No se alteró la precarga ni se ejecutaron scripts de creación. E04 sí generó y revocó su registro de recuperación como parte del comportamiento normal.

### Pruebas ejecutadas

- Frontend `npm test`: **25 aprobadas** (10 Node, 15 React/jsdom). Incluyen etapas anteriores, validación/corrección de email conservando mensaje y vehicleId, error por campo, doble submit, fallo de red, éxito sólo con 201, ruta privada sin sesión, login, recarga, logout y 401 revocado.
- Frontend `npm run build`: aprobado.
- Backend, pruebas relacionadas: **153 aprobadas**. `npm run check`: sintaxis correcta.
- Backend completo `npm test`: **320 aprobadas; 9 omitidas** de integración SQL optativa. La primera ejecución encontró pruebas frontend fuera de su ámbito; se corrigió `jest.roots` y se repitió. No se ejecutaron suites SQL de escritura que exigen Users/BusinessInfo vacíos.
- Integración real separada por HTTP/SQL: E13, E25, rechazo anónimo de E26/E27, S5 y E04 según tabla. No equivale a recorrido visual.

## Levantar ambos proyectos

Node comprobado en este equipo: 24.19.0; respetar engines de cada manifiesto. Si faltan dependencias, `npm ci` en cada proyecto. No iniciar duplicados si los puertos ya responden.

Terminal PowerShell 1:

```powershell
Set-Location C:\TossiMotors
$env:DB_NAME = 'TossiMotors_tpo_test'
npm run dev
```

Terminal PowerShell 2:

```powershell
Set-Location C:\TossiMotors\frontend
npm run dev
```

Abrir http://127.0.0.1:5173/. API: http://127.0.0.1:3000/api. El .env original se conserva: sin la variable explícita de terminal apunta a la base original. Ver [manual SQL](database-installation.md). Detener cada proceso con Ctrl+C.

## Guion de dos minutos

Preparación: dos ventanas independientes, una pública/privada del navegador sin sesión y otra para ADMIN. En la segunda ingresar localmente con la cuenta de ensayo antes de empezar el cronómetro; no proyectar contraseñas, almacenamiento, JWT ni encabezados Authorization. Abrir DevTools → Network en la pública y seleccionar Fetch/XHR. Dejar listo S5 en SQL Server sobre la base de ensayo. El compañero puede elegir cualquier unidad visible y un asunto nuevo reconocible; no hay ID de vehículo fijo en el formulario.

| Tiempo | Acción y frase |
|---|---|
| 0:00–0:25 | Buscar la unidad elegida y abrirla. «Esta ficha salió de la API y tiene su ID real.» |
| 0:25–0:55 | Completar nombre/email de ensayo, asunto elegido y mensaje; Enviar consulta. «El formulario manda vehicleId; el servidor asigna PENDING.» Mostrar número recibido. |
| 0:55–1:10 | En Network público seleccionar `queries`, método POST; mostrar columna **Status 201** y pestaña **Response** con id/status/createdAt. Evitar Headers y Payload. «El éxito aparece después de esta respuesta.» |
| 1:10–1:40 | Ventana ADMIN: abrir Consultas, localizar mismo asunto e ID, entrar y recargar. «Es la misma consulta y sigue pendiente: leer no cambia el estado.» |
| 1:40–2:00 | Ejecutar S5 por ese ID. «La fila está en SQL Server; no depende de la memoria de React.» |

Para el ID ya creado puede verificarse sin escribir:

```sql
USE [TossiMotors_tpo_test];
DECLARE @queryId INT = 5; -- cambiar por el ID recibido al hacer una nueva demo
SELECT id, vehicleId, subject, status, createdAt, updatedAt
FROM dbo.Queries WHERE id = @queryId;
```

Es una proyección sin datos de contacto de S5 de [demo-verification.sql](../database/demo-verification.sql). Para revisar S5 completo localmente, usar el ID y evitar proyectar campos personales. No ejecutar el archivo completo sobre otro destino sin revisar su USE.

### Comprobaciones manuales complementarias

1. En ventana sin sesión abrir directamente `/admin/consultas/5`: debe mostrar Iniciar sesión, no datos de la consulta.
2. En ADMIN cerrar sesión; volver por URL a la bandeja: debe pedir acceso. Un fallo de red al cerrar debe mostrar error y permitir reintento, no un falso éxito.
3. A 390×844 abrir Menú → Vehículos → Filtros → buscar → ficha. En el formulario escribir **primero el mensaje**, completar email inválido y pulsar Enviar: el error debe asociarse al email y conservar mensaje/unidad. Corregir el email, enviar una sola vez, anotar ID y verificarlo en panel/SQL. También probar `/contacto` sin vehicleId.
4. En las lecturas públicas y el envío de consulta no debe haber Bearer, aunque la pestaña tenga sesión ADMIN. No mostrar el token de peticiones privadas para demostrarlo.
5. El compañero elige nombre/unidad/asunto de ensayo; usar el ID recibido y no asumir que siempre será 5. Si un envío queda incierto por red, buscar su asunto en el panel antes de repetirlo.

## Correo: cómo cerrar el pendiente

La prueba realizada cubrió el 202 y la compensación al fallar SMTP. Falta configurar localmente SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_FROM y, si corresponde, SMTP_USER/SMTP_PASSWORD según `.env.example`, reiniciar la API y usar una cuenta de ensayo existente cuyo email sea una casilla que el equipo controle. No se confirmó el control de la casilla de la cuenta actual y no se enviaron mensajes externos desde esta prueba.

Desde Postman local solicitar E04 con ese email; quien controle la casilla debe comprobar recepción efectiva, spam, fecha y destinatario. No compartir token ni contraseña en chat/capturas/informe. Un 202 no basta. Las pantallas y el cambio completo de contraseña corresponden a etapa 04.

## Explicación y pregunta docente

«Elegimos reutilizar el formulario porque Contacto y la ficha piden lo mismo, y lo puedo mostrar así: en Contacto es una consulta general; en la ficha recibe el vehículo por props y envía su ID. React valida para ayudar a completar, Express vuelve a validar y el service decide el estado inicial. El repository guarda en SQL. La ruta privada de React organiza la pantalla, pero el permiso real lo verifica el backend.»

Pregunta de práctica: si alguien intenta enviar `status: 'ANSWERED'` desde afuera de React, ¿qué capa lo rechaza y quién decide PENDING?

Pregunta preparada para la profesora: **«Mostramos el registro del primer administrador y las altas siguientes desde el panel. ¿Les sirve que demostremos ambos casos así?»** Es una consulta sobre la demostración prevista: esas dos pantallas no forman parte del frontend completado en esta etapa.

Pendientes: ensayo ADMIN real, dos ventanas y móvil (manuales por decisión del usuario); configuración SMTP/casilla controlada y recepción efectiva. Se conservan moneda y fotos pendientes de etapa 02. Sin push, deploy ni avance a etapa 04.
