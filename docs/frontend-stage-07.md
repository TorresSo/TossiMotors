# Etapa 07 — Bandeja e información institucional

20/11/2026. E22–E29 conectados en React; backend, esquema y contrato sin cambios. No se inició la etapa 08.

## Qué quedó disponible

- `/admin/consultas` lee E26 con Bearer, filtra por PENDING/READ/ANSWERED y pagina de a 20. El detalle E27 muestra el vehículo si aún existe y no cambia el estado al abrirse.
- `QueryActions` ejecuta E28 sólo al pulsar **Guardar estado**. Permite volver a PENDING, pasar a READ o ANSWERED. «Respondida» registra gestión; no envía correo. E29 requiere confirmar el borrado y acepta 204 sin cuerpo.
- `/admin/comercio` lee E22. Si la API devuelve 404 ofrece E23 POST; si existe, E24 PATCH. Los seis campos obligatorios se validan antes del envío; WhatsApp e Instagram son opcionales. Después de guardar, `Layout` vuelve a leer E22 para actualizar Contacto y el pie sin cambiar JSX.

## Evidencia de esta laptop

- Base efectiva confirmada antes de escribir: `TossiMotors_tpo_test`, con 20 vehículos, 4 categorías, 1 registro institucional y 0 usuarios/consultas al inicio.
- `npm --prefix frontend test`: 44 aprobadas (10 Node + 34 React/jsdom). Las cuatro pruebas nuevas cubren filtro, paginación, lectura sin cambio de estado, consulta sin vehículo, estados explícitos, borrado confirmado, edición y alta institucional ante 404 con dobles.
- `npm --prefix frontend run build`: aprobado. El backend no cambió; en esta laptop sus 320 pruebas y `npm run check` habían aprobado al instalar el proyecto.
- Recorrido HTTP con servicios, repositorios y SQL Server reales en `.tmp/stage07-http-sql.cjs` (script local ignorado): consulta general #3 y consulta vinculada #4; categoría #6 y vehículo #22 temporales. S5 confirmó PENDING → READ → ANSWERED → PENDING para #3; abrir el detalle conservó estado y `updatedAt`. Tras borrar sólo el vehículo temporal, S5 confirmó `vehicleId=NULL` y mensaje intacto en #4. Filtro por estado y DELETE 204 comprobados.
- S6 confirmó edición de horario con PATCH 200 y GET público actualizado, POST sobre el registro existente 409 sin alterar el dato, y restauración del horario original. Los dos registros de consulta, la categoría, el vehículo y el administrador temporal se eliminaron. Conteos antes/después: 0 usuarios, 0 consultas, 20 vehículos, 4 categorías. El registro institucional permanece.
- El alta E23 con BusinessInfo ausente se cubrió con dobles y pruebas de backend existentes; no se borró la precarga para forzar ese caso.

El recorrido visual de bandeja/formulario en navegador y móvil sigue pendiente. Las pruebas React usan jsdom; el recorrido HTTP/SQL no equivale a una inspección visual. SMTP y recepción real también siguen pendientes.

## Cómo repetirlo vos

1. Con backend en `http://127.0.0.1:3000` y frontend en `http://127.0.0.1:5173`, registrá el primer administrador si la base sigue sin usuarios. Guardá su contraseña localmente; no la compartas en el chat.
2. En Contacto enviá una consulta general con un asunto reconocible. En el panel, abrí **Bandeja de consultas**, filtrá Pendiente y buscá ese ID. Abrirlo no lo marca como leído.
3. Cambiá a **Leída** y luego **Respondida**, guardando cada vez. Recargá; el estado debe persistir. «Respondida» no acredita envío de correo. En SSMS, seleccioná `TossiMotors_tpo_test`, comprobá `SELECT DB_NAME()` y ejecutá S5 de `database/demo-verification.sql` con `@queryId` igual al ID real.
4. En **Información del comercio**, cambiá sólo un horario de ensayo y guardá. Recargá Contacto y el pie: ambos muestran el dato nuevo. Compará S6 antes/después con `id=1`; restituí el horario original al terminar.
5. Para probar una consulta sin vínculo, creá una categoría y un vehículo temporales, enviá una consulta desde su ficha y anotá el ID. Borrá únicamente ese vehículo temporal. El detalle conserva mensaje y muestra ausencia de vehículo; S5 muestra `vehicleId=NULL`. No borres una unidad precargada.
6. Probá a 390×844 y en escritorio. Antes de borrar una consulta temporal, comprobá que **Cancelar** conserva el registro y que **Confirmar eliminación** devuelve 204; S5 por ese ID debe quedar sin filas.

Elegimos un cambio de estado explícito porque abrir una consulta sólo debe leerla; lo puedo mostrar abriendo el detalle, comparando S5 sin cambios y después pulsando **Guardar estado** para observar el UPDATE. Para el dato administrable, cambiamos un horario desde el panel y Contacto y el pie lo volvieron a leer de la API, sin tocar JSX.

**Pregunta de defensa:** ¿Por qué «Respondida» no prueba que se haya enviado un correo?
