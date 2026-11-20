# Etapa 09 — Revisión integral de la segunda entrega

20/11/2026. Evidencia actual de esta laptop y de `TossiMotors_tpo_test`. Se revisó el contrato H01 y E01–E30. No se inició el empaquetado de la etapa 10.

| Grupo y pantalla | Acción y evidencia observable | Estado |
|---|---|---|
| H01, API | `/api/health` devolvió 200 antes y después de reiniciar el backend; `db:check` conectó a SQL Server. | Verificado |
| E08, E13, E14, E22; Inicio, catálogo, ficha, Nosotros y Contacto | Navegador público, 20 publicaciones, filtros y detalle; búsqueda sin resultados devolvió 200 y `meta.total=0`; E22 respondió 200 sin token. Las pruebas del cliente comprobaron que las lecturas públicas no adjuntan Bearer aun con sesión ADMIN. | Verificado |
| E01–E03, E06, E07, E30; Registro, Ingreso, Perfil y panel | Registro temporal #11, ingreso ADMIN y acceso a la bandeja; otra pestaña sin sesión fue redirigida al ingreso. API privada sin token: 401. Validación de registro, ingreso, perfil y alta ADMIN en navegador; logout cerró la sesión. La suite SQL de autenticación pasó 1/1. | Verificado |
| E04–E05; Recuperar y Restablecer | Formularios y errores por campo comprobados; solicitud válida devolvió 202 y S7 mostró token revocado por falta de SMTP. Los tests automatizados cubren uso único, vencimiento y revocación. No hay `SMTP_HOST` en `.env`; falta configurar casilla SMTP, recibir el correo y completar el flujo con el token real en navegador. | Pendiente: recepción real |
| E09–E12; Categorías ADMIN y selector público | Validación en navegador; suite SQL 2/2. API: 422 por nombre inválido, 409 por nombre duplicado y categoría ocupada; categoría temporal creada y borrada con 204. | Verificado |
| E15–E21; Vehículos ADMIN, catálogo y ficha | Validación de B4 en navegador; suite SQL 3/3, con estados, visibilidad, galería, precio y borrado. Listado y ficha en móvil/escritorio revisados en etapa 08. | Verificado |
| E25–E29; Contacto, ficha y bandeja | S5 antes: 0 consultas. POST creó #8 PENDING; S5 mostró ID, asunto y fecha. Tras reiniciar backend, S5 encontró #8 sin cambios y la bandeja ADMIN mostró el mismo ID. Recorrido HTTP/SQL adicional creó #9/#10, probó PENDING→READ→ANSWERED→PENDING, consulta desvinculada y DELETE; registros temporales limpiados. API: 400 por consulta inválida. | Verificado |
| E23–E24; Institucional ADMIN, Contacto y pie | Formulario validado en navegador. En base con precarga, PATCH cambió S6, GET público reflejó el dato y se restauró; POST sobre registro existente dio 409. E23 con registro ausente está cubierto por tests con dobles, pero el runner `test:contact:sql` exige BusinessInfo vacío y esta base contiene su precarga. | E24 verificado; E23 SQL pendiente |

## Comprobaciones y límites

- `npm.cmd test -- --silent`: 320 aprobadas; 9 integraciones SQL optativas omitidas por el comando general. `npm.cmd run check` y `npm.cmd run db:check`: aprobados.
- `npm.cmd --prefix frontend test`: 10 Node + 34 React/jsdom aprobadas. `npm.cmd --prefix frontend run build`: aprobado.
- Suites SQL ejecutadas secuencialmente en la base autorizada: autenticación 1/1, vehículos 3/3, categorías 2/2. `npm.cmd run test:sql -- '.\SQLEXPRESS' TossiMotors_tpo_test`: restricciones, rollback y 69 columnas de siete modelos aprobados. El runner de Contacto no se ejecutó porque exige un registro institucional vacío; no se borró la precarga para forzarlo.
- S8 final: 20 vehículos, 20 precargas identificables, 0 sin imagen, 0 sin principal, 0 sin categoría y 0 consultas con referencia rota. Datos de ensayo eliminados: 20 vehículos, 4 categorías, 0 usuarios, 0 consultas y 0 tokens de recuperación.
- Formularios revisados en navegador: Contacto, registro inicial, ingreso, solicitud/restablecimiento de clave, categoría, vehículo, comercio, perfil y alta ADMIN; errores por campo visibles. Inicio, catálogo, ficha y panel se revisaron a 1440×900, 390×844 y anchos intermedios en [etapa 08](frontend-stage-08.md). Se comprobaron dos pestañas con permisos distintos en esta etapa.
- Faltan una casilla SMTP configurada y las fotos reales de las 20 unidades; la moneda comercial sigue sin acuerdo. Para repetir `test:contact:sql` se necesita una **base de ensayo nueva y autorizada, con esquema pero sin seed**. Después de configurar SMTP, solicitar recuperación desde `/recuperar`, comprobar recepción, usar el token en `/restablecer` e ingresar con la nueva clave; no exponer el token en documentación.

No se detectaron fallos de implementación en este recorrido y no se modificó código para la etapa 09. Los datos de la primera entrega y las cifras de septiembre no se usan como prueba actual.
