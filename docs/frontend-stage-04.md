# Etapa 04 — Acceso, perfil y recuperación

Fecha: 19/11/2026. Alcance: E01–E07 y E30. Se conservan las etapas 01–03; no se implementan etapas posteriores.

## Pantallas y responsabilidades

- `/registro`: primer ADMIN con E01; el servidor responde REGISTRATION_CLOSED si ya existe cualquier usuario. No se vacía la base para demostrarlo.
- `/ingresar`: E02; credenciales incorrectas no crean sesión. Enlaces a registro y recuperación.
- `/admin/usuarios/nuevo`: E30, requiere ADMIN; muestra ID de la cuenta creada. No envía rol.
- `/admin/perfil`: E06/E07. Nombre/apellido hasta 80 caracteres, correo válido hasta 254, teléfono obligatorio hasta 30 con dígitos/separadores. Cambiar correo requiere contraseña actual. EMAIL_IN_USE marca correo; INVALID_CREDENTIALS marca contraseña y conserva sesión. UNAUTHENTICATED elimina sesión y vuelve al login con aviso. reauthenticationRequired=true también exige nuevo login.
- `/recuperar`: E04 público, incluso con sesión abierta; éxito sólo tras 202 genérico, sin afirmar entrega.
- `/restablecer`: E05 público; token en campo oculto, nunca en URL ni almacenamiento. Contraseña nueva de al menos 12 caracteres y máximo 72 bytes UTF-8. Token inválido/vencido/usado muestra error y permite solicitar otro. Tras 200 se limpian campos sensibles y se solicita login.
- Logout conserva E03: sólo cierra normalmente después del 204; fallo de red permite reintentar.

AccountForm reutiliza campos y validaciones, bloquea doble envío y conserva lo escrito al fallar. No persiste contraseñas ni token de recuperación. La única excepción de 401 que conserva sesión es PATCH /users/me con INVALID_CREDENTIALS. El correo explica Ingresar → Recuperar contraseña → Ya tengo un token.

## Evidencia ejecutada

| Prueba | Resultado observado |
|---|---|
| `npm test` backend | 320 aprobadas; 9 integraciones opcionales omitidas por sus precondiciones. |
| `npm run check` backend | Sintaxis correcta. |
| `npm test` en frontend | 31 aprobadas: 10 cliente/catálogo y 21 React con jsdom. No acreditan diseño visual. |
| `npm run build` en frontend | Aprobado después de corregir una importación duplicada. |
| HTTP real + SQL, proceso aislado con rutas/services/repositorios reales | DB_NAME() confirmó TossiMotors_tpo_test antes de escribir. Sólo transporte de correo sustituido por captura en memoria. |
| E01/E30 | Registro cerrado 409; nueva cuenta ADMIN 201; duplicado 409; alta privada sin sesión 401. Bootstrap exitoso cubierto por pruebas backend con dobles; no se vació Users. |
| E06/E07 | GET 200; contraseña actual incorrecta 401 INVALID_CREDENTIALS y siguiente GET 200; duplicado 409; edición nombre 200 sin reautenticación; correo 200 con reauthenticationRequired=true y JWT anterior 401. |
| E04/E05/E02/E03 | 202; reset 200; reutilización 400; contraseña anterior 401; nueva contraseña 200; logout 204 y JWT anterior 401. |
| Persistencia/limpieza SQL | Cuenta temporal con nombre/correo editados, tokenVersion=3 y reset usado (usedAt). Se quitaron únicamente resets/cuentas temporales por sus IDs. |

La preparación insertó una cuenta temporal de prueba, sin utilizar ni modificar la cuenta existente; la segunda cuenta se creó por E30. No se presenta esa preparación como un registro público exitoso. Conteos antes/después idénticos: Users=1, Vehicles=21, VehicleImages=22, Queries=1. Evidencia local sin secretos en `.tmp/stage04-evidence.json`; ejecutor local `.tmp/stage04-http-sql.cjs`. La prueba usa un puerto temporal y su propia instancia HTTP; no acredita un recorrido visual contra el servidor habitual.

## Levantar y repetir

Terminal PowerShell backend:

```powershell
Set-Location C:\TossiMotors
$env:DB_NAME = 'TossiMotors_tpo_test'
npm run dev
```

Terminal PowerShell frontend:

```powershell
Set-Location C:\TossiMotors\frontend
npm run dev
```

Si ya están corriendo, reutilizá esos procesos. Abrí http://127.0.0.1:5173. La API escucha en 3000 y Vite usa proxy `/api`. No arranques pruebas de escritura con la base original por defecto.

1. En Ingresar, probá credenciales incorrectas. Luego usá localmente una cuenta de ensayo ADMIN. Desde Alta de administrador creá otra cuenta de ensayo y anotá su ID. Repetir correo debe mostrar conflicto.
2. Cerrá sesión e ingresá con la cuenta recién creada. En Mi perfil editá nombre y recargá: debe persistir. Cambiá el correo: primero contraseña actual incorrecta (error junto al campo, sesión conservada), después correcta (vuelve a Ingresar). Ingresá con el nuevo correo.
3. Cerrá sesión y abrí directamente `/admin/perfil`: debe volver a Ingresar. Para demostrar revocación con dos sesiones, ingresá con la misma cuenta en dos ventanas independientes; cerrá una sesión y recargá el perfil en la otra: exige login.
4. Abrí Registro inicial: en esta base ya inicializada, un formulario válido recibe registro cerrado. No borres usuarios para abrirlo.
5. Repetí en navegador emulado 390×844 registro/recuperación: validá, corregí y comprobá conservación de campos. Esta comprobación visual sigue manual por la decisión previa del usuario sobre el navegador; no se afirma realizada.

Network: activá Fetch/XHR y mirá las columnas de método/ruta/estado (201 alta, 200 perfil/reset/login, 202 solicitud, 204 logout). Para demostrar reautenticación mirá solamente la respuesta de PATCH /users/me. No abras ni captures Authorization, cuerpos de login/reset o respuestas con tokens; no exportes HAR.

## Pendiente: correo recibido en casilla controlada

Se comprobó que readAuthConfig().smtp es null. El circuito independiente usó transporte en memoria y no envió correo externo. Un 202 no acredita recepción. Se mantienen pendientes recepción real, cambio y login desde la UI con ese correo real.

1. Configurá localmente SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_FROM y, si el proveedor lo requiere, SMTP_USER/SMTP_PASSWORD en `.env` siguiendo `.env.example`. No compartir ese archivo ni credenciales. Reiniciá backend con DB_NAME de ensayo.
2. Desde el panel creá una cuenta de prueba cuyo correo sea una casilla controlada por el equipo. Entrá a Recuperar contraseña y solicitá recuperación para esa cuenta. Observá 202.
3. Comprobá llegada efectiva en la bandeja o spam; registrá sólo hora de recepción y resultado. Dentro de 20 minutos, copiá el token directamente a Ya tengo un token. No pegarlo en chat, capturas ni informes.
4. Elegí una clave nueva, enviá y observá 200. Volvé a `/restablecer` y probá el mismo token antes de descartarlo: debe devolver 400. No solicites otro token antes de comprobar reutilización.
5. Probá login con la clave anterior (401) y la nueva (200). Eliminá el token del portapapeles. Registrá resultados sin cuerpos, credenciales ni tokens.

## Para explicarlo

Elegimos distinguir el código del error, además del HTTP 401, porque una contraseña actual mal escrita no vuelve inválida la sesión; y lo puedo mostrar así: el campo queda marcado y puedo corregirlo, mientras que una sesión revocada vuelve al login.

React valida para orientar, conserva campos y oculta pantallas privadas. El middleware verifica JWT, usuario vigente, versión de sesión y rol, y valida entradas antes del controller: bloquea también peticiones directas sin React. El service aplica reglas de negocio dentro de la transacción: primer administrador, correo único, contraseña actual, consumo único del reset e invalidación de sesiones. El repositorio realiza la persistencia SQL; ocultar un botón no reemplaza estas comprobaciones.

Pregunta para practicar: ¿por qué dos respuestas 401 pueden provocar comportamientos distintos en Mi perfil?

Pregunta para la profesora: «Mostramos el registro del primer administrador y las altas siguientes desde el panel. ¿Les sirve que demostremos ambos casos así?».
