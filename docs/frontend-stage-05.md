# Etapa 05 — Categorías

19/11/2026. Se implementa sólo la etapa 05, reutilizando E08–E12 del backend y las sesiones de la etapa 04. No hay cambios de esquema ni endpoints nuevos.

## Implementación

Panel → Categorías (`/admin/categorias`) consume GET /api/admin/categories (E09): todas, activas e inactivas. Alta (E10 POST, 201) y edición (E11 PATCH, 200) comparten CategoryForm. Nombre obligatorio de hasta 80 caracteres, descripción opcional de hasta 500; trim, rechazo de NUL y active booleano. Descripción vacía se envía como null. Los límites coinciden con src/validators/categories.js, que cuenta longitud JavaScript tras trim.

El formulario conserva lo escrito ante conflicto o fallo de red y bloquea doble envío. El 409 de nombre duplicado se muestra junto al nombre. El borrado E12 requiere confirmación con nombre visible; cancelar no llama a la API. Sólo el 204 confirma eliminación. El 409 muestra el motivo del backend y conserva la fila. El panel vuelve a solicitar el listado tras cada escritura.

El catálogo conserva E08 público, sin JWT: la API entrega sólo categorías activas. Al entrar al catálogo desde el enlace del panel o recargarlo vuelve a pedir las opciones; no hay lista fija en React. Una pestaña del catálogo que ya estaba abierta necesita recargarse para ver cambios realizados en otra ventana: no se implementa actualización en tiempo real.

## Evidencia

- Frontend: `npm test`, 35 aprobadas (10 Node y 25 React/jsdom). Alta/edición, selector con nuevo nombre, exclusión de inactivas, confirmación/cancelación, eliminación 204, conflicto 409, límites y conservación ante fallo. jsdom no acredita diseño visual ni navegación en un navegador real.
- Backend: `npm test -- --runInBand`, 320 aprobadas y 9 integraciones opcionales omitidas. Se amplió la prueba de categorías para comprobar 409 también cuando el vehículo asociado tiene active=false.
- `npm run check` y build de frontend aprobados.
- HTTP real y SQL ejecutados en proceso aislado con las rutas, services y repositorios reales; conexión compartida verificada con DB_NAME() = TossiMotors_tpo_test antes de escribir. Usuario temporal de preparación, credenciales aleatorias sólo en memoria; no se utilizó ni modificó la cuenta existente.
- Categoría temporal #22: alta 201, duplicado 409, cambio de nombre 200, desactivación/reactivación cuando estaba vacía y eliminación 204. E08 sin JWT reflejó el nombre, la exclusión/reaparición y la eliminación. E09 conservó la inactiva.
- Categoría ocupada #16, vehículo #17 activo: DELETE devolvió 409. Se ejecutaron los SELECT S2 y S3 extraídos de database/demo-verification.sql, con categoryId=16, active=NULL y publicOnly=0; resultados completos idénticos antes/después. Para #22, S2 devolvió cero filas tras eliminarla.
- Conteos antes/después: Users=1, Categories=5, Vehicles=21, VehicleImages=22, Queries=1. Se eliminaron sólo las filas temporales creadas para la prueba. Evidencia local sin secretos: .tmp/stage05-evidence.json; ejecutor local: .tmp/stage05-http-sql.cjs.

El caso con vehículo inactivo está cubierto por dobles y por la consulta del repositorio que cuenta sin filtro active. No se alteraron vehículos existentes para simularlo en SQL. La prueba visual queda manual, según la decisión previa del usuario sobre el navegador. La recepción SMTP pendiente de etapa 04 no bloquea categorías.

## Repetición manual

En una terminal PowerShell:

```powershell
Set-Location C:\TossiMotors
$env:DB_NAME = 'TossiMotors_tpo_test'
npm run dev
```

En otra:

```powershell
Set-Location C:\TossiMotors\frontend
npm run dev
```

Reutilizá los procesos si ya están corriendo. Abrí http://127.0.0.1:5173 e ingresá con una cuenta de ensayo.

1. Panel → Categorías → Nueva categoría. Creá `Ensayo categorías` con descripción y activa. Anotá el ID devuelto, sin asumir que será 22. Network debe mostrar POST /api/admin/categories, 201. No mostrar Authorization.
2. Intentá crear el mismo nombre: conflicto junto al campo, sin perder descripción. Cancelá y editá la original; cambiá nombre y descripción. Abrí Ver selector del catálogo público: aparece el nombre actualizado, sin editar código. Volvé al panel.
3. Desactivá la categoría temporal vacía. El panel la conserva como Inactiva y al volver al catálogo deja de estar en el selector. Reactivala y repetí. Probá también a 390×844 abriendo Filtros.
4. Elegí Eliminar: confirmá que aparece el nombre. Cancelá una vez y comprobá que no hubo DELETE; repetí y confirmá. Debe devolver 204 y desaparecer del panel y del selector al volver al catálogo.
5. Intentá eliminar una categoría con vehículos: confirmación, 409 y mensaje «La categoría tiene vehículos asociados». La fila debe permanecer.
6. En SSMS seleccioná TossiMotors_tpo_test y verificá `SELECT DB_NAME()`. En database/demo-verification.sql usá el ID ocupado real en @categoryId, @active=NULL, @vehicleId=NULL, @publicOnly=0 y @q=NULL. Ejecutá las declaraciones y **sólo S2/S3** antes y después del 409: mismos IDs y datos. Para el ID temporal borrado, S2 debe devolver cero filas. No ejecutar S1/S5 si no se necesita mostrar datos personales.

## Ensayo preparado para etapa 06 (no implementado aquí)

1. Crear categoría temporal activa y unidad temporal asociada desde el futuro formulario de vehículos. Registrar ambos IDs.
2. Con vehículo activo, desactivar categoría: desaparece de E08 y la unidad se oculta públicamente; E09 conserva categoría y S3 con publicOnly=0 muestra que vehicle.active sigue true.
3. Reactivar categoría: reaparece la unidad sin modificar su estado individual.
4. Desactivar sólo el vehículo temporal; intentar eliminar su categoría: 409. Comparar S2/S3 antes/después y comprobar que ambos registros permanecen.
5. Eliminar primero la unidad temporal; entonces eliminar la categoría vacía, 204. Nunca usar una precarga como material de borrado.

## Defensa

Elegimos mostrar el motivo del conflicto porque el administrador necesita saber cómo resolverlo, y lo puedo mostrar así: un nombre duplicado se corrige en el formulario; una categoría ocupada no se puede borrar aunque sus vehículos estén inactivos.

React valida y presenta el error. El middleware autentica ADMIN y valida tipos/límites antes del controller. CategoryService.delete comprueba la regla dentro de una transacción; CategoryRepository.countVehicles consulta SQL sin filtrar active. La FK NO ACTION protege además la integridad ante concurrencia. No depende del botón ni del listado público.

Pregunta para practicar: ¿por qué una categoría sin vehículos visibles puede devolver 409 al eliminarla?
