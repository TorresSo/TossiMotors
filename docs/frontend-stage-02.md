# Entrega 2 · Etapa 02

Fecha: 16/11/2026, Argentina. Implementación local sobre el frontend de etapa 01. Estado: código, pruebas con dobles e integración HTTP/SQL verificados; aceptación visual pendiente por permiso del navegador. No se implementaron formularios de consulta, login ni panel.

## Qué cambió

- Inicio `/`: portada automotriz ilustrativa, acción Ver vehículos, primeras tres publicaciones por ID desde E13 y datos institucionales de E22.
- Nosotros `/nosotros`: nombre, descripción, contacto y horario de E22. Cabecera y pie usan el mismo recurso institucional. Instagram y WhatsApp ausentes no generan rótulos. Son textos libres según el contrato; no se inventan destinos de enlaces.
- Catálogo `/vehiculos`: E08 alimenta categorías; E13 resuelve texto, categoría, condición, disponibilidad, orden y páginas de nueve. `0 km` y `Usados` abren ese catálogo con ZERO_KM/USED. Tres columnas de escritorio, dos intermedias y una en móvil; filtros plegables y menú móvil.
- Ficha `/vehiculos/:id`: E14 muestra ID, nombre, categoría, galería, descripción, precio y datos técnicos. Regreso al catálogo con selección conservada, incluso abriendo la URL desde cero.
- Se reutiliza el cliente HTTP de etapa 01. Las cuatro operaciones declaran access=public y no adjuntan Bearer aunque haya un token disponible. Backend y esquema permanecen intactos.

Referencias visuales: láminas 1, 2 y 5 de [segunda presentación](segunda-presentacion.md), ya inspeccionadas en etapa 01. Se conservan carbón, claros y azul; se omiten acciones no implementadas, destacados y filtros sin endpoint. No se encontró frontend-skill instalada al buscar en skills y caché de plugins.

## Evidencia de esta etapa

| Requisito / acción docente | Evidencia observable y resultado |
|---|---|
| RF-01/02, E22: leer comercio y horario | HTTP por proxy y SELECT BusinessInfo coinciden. UI compartida probada con datos sintéticos; redes opcionales omitidas. |
| RF-03/25, E13/E08: abrir catálogo y categorías | API devuelve 21 unidades públicas y categorías reales. Página 1 y 2 devuelven nueve IDs distintos; orden descendente de precio verificado. |
| RF-05/06, E13: buscar una unidad y su categoría | Toyota Yaris XS, id=17, categoryId=16, Hatchback. Búsqueda con nombre y categoría devuelve [17]. SELECT Vehicles JOIN Categories coincide con API. |
| RF-04, E14: abrir ficha | API devuelve el mismo ID, categoría y precio que SQL. Prueba de componente verifica los seis datos técnicos y galería. |
| Vacío y limpiar | HTTP: sin-coincidencias-etapa02-20261116 devuelve data=[] y total=0; sin filtro devuelve total=21. Prueba de componente hace clic en Limpiar filtros y recupera listado con doble de API. |
| Regreso después de recargar ficha | Prueba de componente desmonta el router y lo recrea con la URL de ficha. Al volver conserva texto y categoría. Prueba unitaria conserva además condición, disponibilidad, orden y página. |
| Público con token disponible | Prueba del cliente para E08/E13/E14/E22 inyecta un token sintético y comprueba ausencia de Authorization y credentials=omit. No se abrió una sesión ADMIN real: la UI de login corresponde a etapa 03. |
| Carga, error, imagen rota, 404 y reintento | Pruebas React/jsdom con respuestas controladas. No equivalen a prueba visual en navegador. |
| Escritorio 1440×900 y móvil 390×844 | Pendiente. El navegador rechazó acceso a 127.0.0.1:5173; después de la autorización del usuario en chat informó un permiso guardado o política que deniega el origen. No se intentó eludirlo. Ninguna prueba en celular físico ni navegador emulado acreditada. |

Base de lectura: `TossiMotors_tpo_test`, confirmada por DB_NAME() usando la conexión Sequelize compartida. Conteos antes/después: 21 vehículos y 22 imágenes. Sólo SELECT y GET; no se alteraron filas, precarga ni esquema. Lectura HTTP realizada desde PowerShell/Node a través de Vite, no desde un navegador. El proceso API de ensayo fue iniciado en etapa 01 con DB_NAME explícito; el .env conservado por defecto apunta a TossiMotors.

Pruebas ejecutadas:

- `npm test` en frontend: 9 pruebas Node y 6 React/jsdom aprobadas (15). Un fallo inicial real de selección de categoría al cargar opciones se corrigió usando un select controlado; un selector ambiguo de la prueba se corrigió también. Repetición completa aprobada.
- `npm run build` en frontend: aprobado.
- En backend: `npm test -- --runTestsByPath tests/vehicles.test.js tests/vehicle-repository.test.js tests/categories.test.js tests/business-info.test.js`: 115 pruebas aprobadas. Son pruebas con dobles y SQL generado, no suites de escritura SQL.
- Integración real separada: GET de las cuatro operaciones y SELECT, con búsqueda, vacío, limpieza, dos páginas, precio descendente, ambas condiciones, ambas disponibilidades e información institucional coincidente.

## Repetir el recorrido

Node comprobado: 24.19.0. Frontend con pruebas requiere una versión que satisfaga `^22.22.2 || ^24.15.0 || >=26.0.0` por jsdom. La documentación de etapa 01 conserva su requisito histórico anterior.

PowerShell, terminal 1:

```powershell
Set-Location C:\TossiMotors
# npm ci si faltan dependencias
$env:DB_NAME = 'TossiMotors_tpo_test'
npm run dev
```

PowerShell, terminal 2:

```powershell
Set-Location C:\TossiMotors\frontend
# npm ci si faltan dependencias o se actualizaron desde otra copia
npm run dev
```

No iniciar duplicados si los servidores ya responden. Abrir http://127.0.0.1:5173/. Configuración y proxy: [etapa 01](frontend-stage-01.md). Nunca pegar secretos en el navegador o la documentación.

1. En Inicio, pulsar Ver vehículos. En escritorio, verificar tres tarjetas por fila.
2. Buscar `Toyota Yaris XS`, categoría `Hatchback`, y pulsar Buscar. Abrir la ficha: debe decir Publicación #17.
3. Recargar esa URL y pulsar Volver al catálogo. Texto y categoría deben seguir seleccionados. Desde una página 2, cambiar y aplicar filtros u orden: debe volver a página 1.
4. Buscar `sin-coincidencias-etapa02-20261116`. El estado vacío ofrece Limpiar filtros. Pulsarlo: el total comprobado es 21.
5. Verificar 0 km y Usados en el menú; son el mismo catálogo filtrado. Probar Disponible/No disponible y orden por precio.
6. DevTools → barra de dispositivos → Responsive → 1440×900 y luego 390×844. En móvil abrir Menú → Vehículos → Filtros, repetir búsqueda/categoría, entrar, recargar ficha y volver. Reabrir Filtros y comprobar selección. Verificar que no haya desplazamiento horizontal ni controles cortados.
7. Network → Fetch/XHR: buscar `vehicles`, `categories` y `business`. Abrir la respuesta `vehicles`: `data` contiene unidades; `meta` contiene `page`, `limit`, `total`. La ficha pide `/api/vehicles/17` sin filtros al backend; la URL del navegador conserva filtros para el regreso. No debe enviarse Authorization en estas lecturas.

## Explicación para la defensa

**Props:** el catálogo entrega a `VehicleCard` el objeto `vehicle` que llegó de la API y `catalogSearch`, que permite construir el enlace de regreso. La misma tarjeta muestra cualquier unidad sin tener su nombre o precio escrito dentro. React recibe `key={vehicle.id}` para identificarla; key es especial de React, no una prop que lea el componente.

**URL:** guarda `q`, `categoryId`, `condition`, `available`, `page`, `limit`, `sortBy` y `sortOrder`. Los cambios del formulario se aplican al pulsar Buscar. Cambiar filtros u orden reinicia página; paginar conserva los demás parámetros. La ficha copia esa selección a su propia URL, de modo que el regreso no dependa de memoria temporal.

**SQL mediante API:** Express valida el pedido, el service decide la visibilidad pública y el repository consulta Vehicles con Categories e imágenes. SQL filtra, ordena y pagina; Express serializa `data` y `meta`. React no descarga todo el inventario para simular filtros y no conoce credenciales SQL.

«Elegimos guardar la selección en la URL porque así no se pierde al abrir y recargar una ficha, y lo puedo mostrar así: busco el Yaris, abro la publicación 17, recargo y vuelvo con los mismos filtros.»

Pregunta de práctica: si agregamos una unidad a la base mediante la API, ¿por qué no hace falta escribir una tarjeta nueva en JSX?

## Pendientes concretos

- Habilitar el origen local en los permisos del navegador de la app y completar la verificación visual en los dos tamaños. La autorización del chat no cambió ese permiso guardado. Los tests jsdom no evalúan CSS, desbordes ni conectividad del navegador.
- Acordar moneda: el [modelo](data-model.md) y README siguen sin definirla. Se muestran importes con dos decimales y sin símbolo ni ARS/USD.
- Aportar/verificar fotos de las unidades y guardarlas como URLs en la API en la etapa correspondiente. La precarga actual usa placehold.co: se muestra “Fotografía de la unidad pendiente”, sin presentar autos ajenos como stock. Imágenes reales de la API mantienen proporción 3:2 y tienen alternativa legible si fallan. La galería se prueba con imágenes sintéticas.
- La portada es una fotografía ilustrativa de Mateusz Suski en [Unsplash](https://unsplash.com/photos/a-car-driving-down-a-winding-mountain-road-oPz6pmooCyA), no una unidad del catálogo. Su URL respondió HTTP 200 image/jpeg. Es un recurso visual editorial; los datos y fotos de publicaciones siguen viniendo de la API. Depende de red externa, con fondo oscuro de respaldo. Fuentes Barlow/Barlow Condensed con alternativa Arial.

No hubo push, deploy, cambios de backend ni avance a etapa 03.
