# Vehículos e imágenes

Módulo implementado según la solicitud U9. Contrato completo y códigos: [api-contract.md](api-contract.md). Sigue Route → Middleware → Controller → Service → Repository → Model. No agrega dependencias ni cambia tablas o precarga.

## Rutas y permisos

- GET /api/vehicles y /api/vehicles/:id: visitantes ven vehículos activos cuya categoría también está activa. Con Bearer ADMIN válido pueden verse publicaciones inactivas.
- GET /api/admin/vehicles y /api/admin/vehicles/:id: lecturas administrativas previstas, siempre requieren ADMIN.
- POST /api/vehicles: alta, 201.
- PATCH /api/vehicles/:id: actualización parcial, 200.
- PATCH /api/vehicles/:id/active con `{ "active": false }`: publicación, 200.
- PATCH /api/vehicles/:id/availability con `{ "available": false }`: disponibilidad, 200.
- DELETE /api/vehicles/:id: borrado, 204.

Todas las escrituras requieren authenticate y authorize ADMIN. Un JWT revocado, vencido o de usuario inactivo se rechaza. Las peticiones ya autenticadas pueden finalizar aunque se cierre sesión concurrentemente, conforme al límite documentado de logout. Todas las respuestas del módulo tienen no-store y Vary: Authorization.

## Alta de ejemplo

categoryId debe ser el ID de una categoría activa existente; las cuatro categorías de la precarga pueden consultarse en SQL hasta implementar su módulo.

```json
{
  "categoryId": 1,
  "brand": "Toyota",
  "model": "Corolla",
  "version": "XEI",
  "year": 2026,
  "condition": "USED",
  "price": "32000000.00",
  "description": "Vehículo de demostración",
  "fuelType": "Nafta",
  "transmission": "Automática",
  "mileage": 20000,
  "active": true,
  "available": true,
  "images": [
    { "imageUrl": "https://example.com/frente.jpg" },
    { "imageUrl": "https://example.com/lateral.jpg" }
  ]
}
```

Las URLs del ejemplo son ilustrativas. Se aceptan 1..50 imágenes HTTPS sin credenciales, hasta 2048 caracteres cada una y dentro del límite global JSON de 64 KB. No se descargan, inspeccionan ni almacenan archivos binarios. El servidor asigna PHOTO y órdenes consecutivos; la posición cero es la única principal. El índice UNIQUE(vehicleId, displayOrder) respalda la unicidad del orden. No se aceptan isPrimary, displayOrder, imageType ni IDs del cliente.

Se mantiene la decisión previa: name es obligatorio en la representación y se deriva de brand + model + version. No es una entrada editable. Marca/modelo/versión normalizan espacios; version es opcional/nullable; mileage predeterminado 0. active/available predeterminados true en alta. Precio es cadena canónica de dos decimales, de 0.00 a 9999999999.99. Año entero 1..9999 según el diccionario aprobado; kilometraje entero 0..2147483647. No se inventa una regla de kilometraje para ZERO_KM.

PATCH conserva campos omitidos. Si incluye images, reemplaza toda la galería y regenera sus IDs; el orden del array indica el nuevo orden visual. Cambiar sólo los datos mantiene imágenes e IDs. No se puede dejar el conjunto vacío. active y available se cambian mediante sus rutas específicas.

## Lecturas

Ejemplo: `/api/vehicles?q=Corolla&categoryId=1&condition=USED&available=true&page=1&limit=10&sortBy=price&sortOrder=asc`.

q busca nombre completo, marca, modelo, versión y descripción. Usa CHARINDEX con valor escapado por Sequelize; no interpreta comodines SQL. La comparación de mayúsculas/acentos depende de la collation de la base. Listado con data array y meta.page/limit/total; un conjunto vacío devuelve 200. Sólo ADMIN admite active=true/false. Los campos de orden permitidos son id, price, year, mileage, brand, model y createdAt; siempre hay desempate determinista por id.

## Persistencia y transacciones

VehicleService coordina la unidad de trabajo existente; VehicleRepository concentra Sequelize. Alta con include images transaccional. Edición bloquea el recurso vehicle:ID con sp_getapplock para serializar escrituras del backend, actualiza datos y reemplaza imágenes en una transacción administrada. Si falla cualquier paso, se revierten datos e imágenes. La lectura de categoría usa HOLDLOCK dentro de la transacción para conservar su existencia/estado hasta confirmar la asignación. Una categoría inactiva impide nuevas asignaciones; conservar la existente está permitido.

DELETE también usa el bloqueo del vehículo. Las FK físicas eliminan imágenes en cascada y conservan consultas con vehicleId NULL. No se elimina ni modifica una consulta explícitamente desde el repository. No se utiliza sync, alter ni migración: el esquema existente ya permite múltiples imágenes y las acciones de borrado solicitadas.

Las garantías de una imagen mínima y órdenes contiguos corresponden al flujo de aplicación; SQL directo puede incumplirlas. S8 de [data-model.md](data-model.md) detecta vehículos sin imagen. Los listados no constituyen una instantánea transaccional entre count, filas e imágenes: una escritura concurrente puede cambiar el catálogo entre esas lecturas.

## Comprobación

```powershell
npm test
npm run check
# Sólo con base separada ya autorizada y precargada:
npm run test:sql -- '.\SQLEXPRESS' TossiMotors_test
npm run test:vehicles:sql
```

- tests/vehicles.test.js: HTTP/services con repositories sustitutos, permisos, CRUD, filtros, validaciones, galería, rollback y concurrencia lógica.
- tests/vehicle-repository.test.js: SQL generado para MSSQL, proyección pública, propagación de transacciones y bloqueo. No abre conexión SQL.
- tests/vehicles-sql.integration.test.js: tres pruebas optativas de HTTP con repositories reales, precio, búsqueda, cascadas, SET NULL, rollback de alta/edición y concurrencia.

La integración requiere DB_* en el proceso y una base exclusiva ya autorizada TossiMotors_*test (por ejemplo TossiMotors_vehicles_test), con esquema instalado. Los scripts apuntan literalmente a TossiMotors: -d no cambia sus USE. El comando no crea bases ni cambia autenticación; genera y limpia sólo filas propias y usa JWT efímero. No carga .env. En esta preparación el usuario limitó SQL a lecturas por no existir base separada autorizada; la integración queda pendiente. Catálogo/detalle y 20 imágenes se verificaron realmente. Ver [instalación SQL](database-installation.md) y [checklist](first-delivery-checklist.md).

Referencia técnica: Sequelize documenta la carga [separada y ordenada de asociaciones](https://sequelize.org/docs/v6/advanced-association-concepts/eager-loading/), las [transacciones administradas](https://sequelize.org/docs/v6/other-topics/transactions/) y los [table hints de MSSQL](https://sequelize.org/docs/v6/other-topics/dialect-specific-things/).
