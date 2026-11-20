# Etapa 06 — Gestión de vehículos

19/11/2026. Sólo etapa 06; conserva etapas anteriores. E15–E21 ya estaban implementados en backend y se conectaron al panel. No hay cambios de esquema ni contrato.

## Interfaz y contrato

Se consultó visualmente la lámina 3 enlazada en segunda-presentacion.md: menú lateral carbón, lista con fotografía/estados/acciones y formulario compartido dividido en información principal, características, publicación y fotografías. En pantallas angostas el menú se acomoda arriba, la lista usa tarjetas y el formulario una columna. No se incorporaron métricas, destacados, mínimo de precio de un millón ni carga de archivos: no corresponden al contrato.

- `/admin` abre Vehículos. `/admin/vehiculos`: E15 GET /api/admin/vehicles, búsqueda textual, paginación de 12 y orden del servidor por ID descendente. `/admin/vehiculos/:id`: lectura E16 por /api/admin/vehicles/:id, incluso unidades ocultas. Se conserva la búsqueda/página al volver.
- Alta y edición usan VehicleForm. E17 POST /api/vehicles exige 201; E18 PATCH /api/vehicles/:id exige 200. Nombre derivado sólo por servidor, sin campo name enviado. Se muestran los datos retornados por API.
- Categorías desde E09: sólo activas elegibles, excepto que al editar se puede conservar la categoría actual inactiva, como permite el service.
- Límites: marca 80, modelo/versión 100, descripción 4000, combustible/transmisión 40; año entero 1–9999, kilometraje entero 0–2147483647, categoryId entero positivo. Versión vacía se envía null; kilometraje inicia en 0. Condición ZERO_KM/USED. Campos obligatorios de B4 validados antes del envío, con errores junto al campo. Fallos del backend conservan el formulario y muestran su motivo.
- Precio se mantiene como cadena, punto y exactamente dos decimales, rango 0.00–9999999999.99. No se afirma moneda: continúa pendiente la decisión de etapa 02.
- Galería de 1–50 URLs HTTPS absolutas, sin credenciales, hasta 2048 caracteres cada una. Una URL por línea, primera principal. Al editar, por defecto se omite images y se conserva la galería. Marcar Reemplazar toda la galería envía el conjunto completo en el orden de las líneas. No se admite reemplazo vacío. Las fotos existentes usan el componente con alternativa legible ante fallos.
- Publicación activa llama exclusivamente PATCH /api/vehicles/:id/active con active booleano. Disponible llama PATCH /api/vehicles/:id/availability con available booleano. No se envían esos campos en E18. Los controles muestran estado confirmado por API; se bloquean durante su solicitud y muestran error si falla. Cambiar un estado no descarta un borrador del formulario.
- E21 DELETE /api/vehicles/:id exige confirmación con nombre e ID. Avisa que elimina fotos y conserva consultas sin vínculo. Sólo tras 204 regresa al listado.

## Evidencia ejecutada

- Backend `npm test`: 320 aprobadas, 9 integraciones opcionales omitidas. `npm run check`: aprobado.
- Frontend `npm test`: 40 aprobadas (10 Node + 30 React/jsdom). Incluye B4, límites/precio/URLs, alta con ID real de respuesta, rutas ADMIN, galería omitida/reemplazada en orden, endpoints separados, confirmación de borrado, conservación ante fallo y bloqueo de doble envío.
- Frontend `npm run build`: aprobado.
- HTTP real en proceso aislado con routes/services/repositorios reales y SQL Server. DB_NAME() confirmado como TossiMotors_tpo_test antes de escribir. Cuenta ADMIN temporal de preparación con contraseña aleatoria sólo en memoria, eliminada al finalizar; cuenta existente sin cambios. Evidencia sin secretos: .tmp/stage06-evidence.json. Ejecutor local: .tmp/stage06-http-sql.cjs.
- Categoría temporal **23**, vehículo temporal **39**. Alta 201 con dos fotos. S3/S4 se extrajeron del archivo database/demo-verification.sql y se ejecutaron con esos IDs antes/después.
- Precio 100.00 → 250.50 omitiendo images: S3 cambió precio; S4 conservó IDs de imágenes. Reemplazo de dos fotos: S4 mostró nuevos IDs, orden solicitado y principal en displayOrder=0. URLs sintéticas de prueba: se verificó persistencia y orden, no descarga de imágenes externas.
- available=false: GET público sin JWT devolvió 200 y available=false. active=false: ficha pública 404 y listado sin ID 39. Con vehículo inactivo, eliminar categoría 23 devolvió 409. Reactivarlo recuperó el mismo ID en la API pública.
- Categoría inactiva: ficha pública 404 mientras S3 conservaba vehicle.active=true. Reactivar categoría y disponibilidad permitió recuperar el ID 39 en listado público y enviar una consulta.
- Consulta **6**, PENDING: mensaje sintético preservado después de eliminar sólo el vehículo 39 mediante E21 (204). S3/S4 dieron cero filas. SQL y GET /api/queries/6 confirmaron vehicleId=null y el mismo mensaje. La consulta queda guardada para demostrarlo.
- Tras borrar la unidad se eliminó la categoría temporal vacía y la cuenta de preparación. Conteos antes/después: Users 1/1, Categories 5/5, Vehicles 21/21, VehicleImages 22/22, Queries 1/2. Las veinte precargas y demás datos previos se conservaron.

No se acredita recorrido visual en navegador: permanece manual según la decisión previa del usuario. Las pruebas React usan jsdom. El circuito HTTP público acredita respuestas de API, no una captura ni inspección visual de la tarjeta.

## Levantar y repetir

Backend en PowerShell:

```powershell
Set-Location C:\TossiMotors
$env:DB_NAME = 'TossiMotors_tpo_test'
npm run dev
```

Frontend en otra terminal:

```powershell
Set-Location C:\TossiMotors\frontend
npm run dev
```

Reutilizá procesos ya iniciados. Abrí http://127.0.0.1:5173 y usá una cuenta de ensayo. La unidad 39 ya fue eliminada: para repetir, creá otra y anotá su nuevo ID.

1. Panel → Categorías: creá una temporal activa. Vehículos → Nuevo vehículo: elegila, completá campos obligatorios, precio con dos decimales y 1–50 URLs HTTPS de fotos automotrices que controles. Guardá y anotá ID. No uses precargas para borrar.
2. En SSMS seleccioná TossiMotors_tpo_test, comprobá DB_NAME() y ejecutá declaraciones + S3/S4 de database/demo-verification.sql con @vehicleId y @categoryId reales, @publicOnly=0 y @q=NULL. Registrá IDs de fotos.
3. Editá sólo precio, sin marcar reemplazo de galería: mismo ID de unidad y mismos IDs de fotos en S4. Después marcá Reemplazar toda la galería, cambiá las líneas y guardá: nuevos IDs, primera principal y orden de líneas.
4. Desmarcá Disponible. Abrí ficha pública: continúa visible, No disponible. En Network observá PATCH .../availability 200. La ficha pública usa GET sin JWT aunque haya una sesión ADMIN abierta.
5. Desmarcá Publicación activa. Network muestra PATCH .../active 200. La ficha pública devuelve 404 y el catálogo deja de mostrar la tarjeta. Reactivá desde el panel y volvé al catálogo: reaparece el mismo ID.
6. Desactivá la categoría temporal. Verificá ocultamiento público y en S3 active de la unidad todavía true. Reactivá la categoría. También podés probar borrar la categoría con la unidad inactiva: 409; S2/S3 conservan ambos registros.
7. Con categoría y publicación activas, desde la ficha enviá una consulta sintética. Anotá su ID desde el comprobante 201 y ubicala en Consultas; no cambiar estado. El asunto puede elegirlo tu compañero.
8. Desde panel borrá únicamente tu vehículo temporal, confirmando nombre/ID. S3/S4: cero filas. En S5 o GET de la consulta: mensaje igual, vehicleId=null, estado PENDING. La consulta #6 existente permite mostrar ahora ese resultado. Finalmente podés eliminar tu categoría vacía.
9. Repetí interfaz a 390×844: navegación, lista, entrada de URLs, errores y controles. Es comprobación manual pendiente, no realizada en celular físico ni navegador emulado por el agente.

En Network mostrá sólo método, ruta y estado. No mostrar Authorization ni credenciales, ni exportar HAR. Para persistencia usá las proyecciones de S3/S4 y el mensaje sintético de S5.

## Para defenderlo

Elegimos separar publicación y disponibilidad porque una unidad no disponible puede seguir mostrándose, y lo puedo mostrar así: desmarco Disponible y la ficha sigue; desmarco Publicación activa y desaparece. Son dos campos y dos endpoints distintos.

La misma tarjeta reaparece porque no se creó otro vehículo: reactivar modifica un booleano, el listado público vuelve a incluir el mismo ID y VehicleCard recibe sus datos por props. La key sigue siendo ese ID. El nombre y la visibilidad los determina el backend; React no mantiene otra lista comercial.

La galería se reemplaza dentro de la misma transacción que el vehículo. Al eliminar, SQL elimina sus imágenes y deja nulo el vínculo de las consultas; conservar el mensaje permite mantener el historial del contacto.

Pregunta: ¿qué devuelve el sitio público si active=true y available=false, pero la categoría está inactiva?
