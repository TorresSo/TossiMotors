# Prompts para construir y defender la segunda entrega de Tossi Motors

## Cómo usarlos

Abrí el proyecto `C:\TossiMotors` en Codex. Podés trabajar en el mismo chat o abrir uno nuevo en ese mismo proyecto. **Mandá una etapa por vez.** Con el archivo guardado alcanza con pegar este mensaje y cambiar el número en las siguientes etapas:

```text
Leé docs/prompts-entrega-2.md en C:\TossiMotors. Aplicá el acuerdo de trabajo y ejecutá únicamente el prompt 01. Al terminar, guiame para probar el resultado yo mismo.
```

También podés copiar el bloque completo de cualquier etapa. Si una prueba queda pendiente, fijate **qué** falta: una casilla SMTP pendiente deja abierta la recuperación, pero podés seguir trabajando en categorías y vehículos. Más abajo tenés un prompt para retomar una etapa interrumpida y otro para aplicar una devolución de la profesora.

| Cuándo | Etapas | Qué deberías poder hacer vos |
|---|---|---|
| Para la consulta del **13/11** | 01 a 03 | Buscar una unidad y enviar una consulta desde móvil, reconocer su ID en el panel y SQL, y verificar la recepción del correo de recuperación en la casilla de ensayo. |
| Para completar funciones | 04 a 07 | Manejar acceso, vehículos, categorías, consultas e información del negocio desde pantalla. |
| Para preparar el **20/11** | 08 a 10 | Mostrar escritorio y móvil, demostrar persistencia y abrir el paquete que se va a entregar. |
| Para practicar con tu compañero | 11 y 12 | Manejar el teclado, explicar una decisión mirando el código y responder pedidos imprevistos. Se pueden empezar antes con las funciones ya listas. |

El TPO asigna **40% a funcionalidades y calidad técnica, 40% a diseño y usabilidad, y 20% a documentación y presentación**. El cronograma marca el 20/11 como entrega. La ventana de envío por correo del 20/11 al 11/12 proviene del mensaje de Francisco del 6/11. [Análisis y fuentes de la entrega](segunda-presentacion.md)

## Acuerdo de trabajo

Estas instrucciones se aplican a la etapa elegida. Este archivo es material personal para preparar el trabajo.

- Partí del estado actual del proyecto. Leé [AGENTS.md](../AGENTS.md), el [análisis de entrega 2](segunda-presentacion.md) y la parte pertinente del [contrato de la API](api-contract.md). Si una etapa ya tiene trabajo hecho, verificalo y completá lo que falte. Las etapas 01 a 09 autorizan la implementación local que cada una describe. La 10 autoriza documentación y preparación del paquete. Las 11 y 12 son de enseñanza y ensayo.
- Conservá el backend en la raíz y preferí `frontend/` como proyecto React separado si todavía no existe uno. Cada proyecto tiene su manifiesto y lockfile. Usá JavaScript, HTML semántico, CSS y React Router. Organizá páginas, componentes compartidos y llamadas a la API de manera que yo pueda ubicar cada responsabilidad. La autorización final de cada operación privada la decide el backend.
- El sitio público y el panel usan datos del backend. Los rótulos, botones y estilos pertenecen al cliente. Evitá carrito, pagos, métricas, destacados o controles comerciales inventados. Comprobá las pantallas contra los cinco mockups enlazados en el análisis, adaptando sus controles a operaciones reales. Push, deploy y envío del correo de entrega quedan fuera del encargo.
- Para escrituras de pruebas y demo usá la base separada autorizada, verificando el **destino efectivo de la API** antes de escribir. Conservá los datos existentes y las veinte precargas. Identificá las filas temporales por el ID devuelto. Los scripts incluyen `USE` y algunas pruebas necesitan tablas vacías. Seguí el [manual SQL](database-installation.md) para cada precondición. Mantené credenciales, tokens y datos personales fuera del chat, capturas, informes y paquete. Si falta una casilla o un acceso, seguí con las comprobaciones independientes y explicá cómo completar la pendiente localmente.
- Ejecutá las pruebas relacionadas, corregí los fallos provocados por la etapa y repetí la verificación que falló. Para recorridos de interfaz, usá un navegador cuando esté disponible. Distinguí lo comprobado en navegador y SQL, lo cubierto por pruebas con dobles y lo que requiere comprobación manual. Una maqueta, una captura o un build por sí solos no acreditan integración.
- En cada etapa vinculá la acción que podría pedir la profesora con un requisito y una evidencia observable. Cuando haya una pantalla pública, repetí su acción principal en móvil e indicá si fue celular físico o navegador emulado. En 02 y 08 podés usar `frontend-skill` si está disponible, siguiendo los mockups y el alcance de Tossi.
- **Cierre para mí.** En español claro, devolveme el resultado, hasta tres archivos reales que vale la pena abrir, los comandos o clics para reproducirlo y el resultado observado. Enseñame una decisión con la fórmula «elegimos esto porque… y lo puedo mostrar así…». Dejá una pregunta breve para que yo la responda con mis palabras y nombrá los pendientes concretos.

## 01 · Arrancar ambos proyectos y leer un dato real

```text
Aplicá el acuerdo de docs/prompts-entrega-2.md. Construí la base del frontend de la entrega 2. Antes de editar, localizá el frontend si existe, las cinco láminas, el contrato y los scripts SQL. Contrastá las rutas que vas a consumir con los routers de Express y comprobá por lectura qué base usa realmente la API de ensayo. Reutilizá el frontend si existe. Si falta, creá frontend/ con React, JavaScript, React Router y Vite como herramienta de desarrollo. Conservá el backend actual. Configurá el cliente HTTP con una URL de API configurable y resolvé el acceso desde el navegador, preferentemente con proxy local de /api. El cliente debe entender data, meta cuando hay paginación, errores del contrato y el 204 sin cuerpo. Que cada llamada declare si es pública o necesita Bearer.

Armá un layout navegable, cabecera, contenido principal y pie, CSS compartido y una primera página que muestre el nombre y horario reales de GET /api/business. Incorporá feedback de carga y de error. Mostrá sólo enlaces que ya funcionen. Ejecutá el build y abrí el sitio. Decime las carpetas, comandos PowerShell y URLs para levantar backend y frontend en dos terminales. Mi prueba es encontrar en Network la petición que trajo el horario y explicar por qué React habla con Express y Express con SQL Server.
```

## 02 · Darle identidad a Tossi y construir el catálogo

```text
Aplicá el acuerdo de docs/prompts-entrega-2.md. Implementá Inicio, Nosotros, catálogo y ficha con las láminas 1, 2 y 5. Conservá la cabecera carbón, fondo claro, acento azul, portada automotriz y acción «Ver vehículos». Armá una grilla de tres columnas en escritorio que se adapte en móvil. Usá fotos pertinentes, proporciones estables y una presentación legible si falla una imagen. Los datos de las unidades y del comercio, incluidos los del pie, salen de la API. Tratá Instagram o WhatsApp ausentes como opcionales.

Usá E08, E13, E14 y E22. Creá una tarjeta reutilizable y alimentala por props, con el ID real como key. El catálogo comparte la búsqueda por texto, categoría, condición y disponibilidad. «0 km» y «Usados» abren el mismo catálogo filtrado. Usá paginación y orden del servidor, conservá los filtros al volver desde la ficha y volvé a página 1 cuando cambien. La ficha muestra nombre, categoría, fotos, descripción, precio, disponibilidad y datos técnicos. Las lecturas públicas salen sin JWT incluso con sesión ADMIN abierta. Usá la moneda acordada si consta en el proyecto; si falta, mostrá el importe sin afirmar una moneda y dejá la decisión indicada.

Elegí una unidad que devuelva hoy la API, buscala por texto y aplicá su categoría real. Verificá que aparezca el mismo ID. Después elegí una búsqueda sin coincidencias y comprobá que «Limpiar filtros» recupera el listado. A 390×844, abrí los filtros, entrá a esa ficha, recargá su URL y volvé al catálogo: la selección debe conservarse.
```

## 03 · Conectar visitante, consulta y administrador para el 13/11

```text
Aplicá el acuerdo de docs/prompts-entrega-2.md. Cerrá el primer recorrido completo. Creá un mismo formulario para Contacto y para la ficha. Pedí nombre, email, asunto y mensaje; teléfono opcional. La ficha aporta su vehicleId real. Validá antes del envío y mostrá los errores del backend junto al campo. Conservá lo escrito si falla el envío, bloqueá dobles clics en curso y mostrá éxito tras el 201 de POST /api/queries. El estado inicial lo asigna el servidor.

Implementá login con E02, menú y ruta privada, logout con E03, listado y detalle ADMIN con E26 y E27. Si la base de demo aún no tiene usuarios, implementá desde ya el registro inicial E01 para hacer el recorrido y reusalo en 04. Protegé el acceso directo por URL y evitá exponer el listado a visitantes. Abrir una consulta conserva su estado.

Ejecutá el recorrido en dos ventanas con datos de demostración: buscá un auto, enviá una consulta con asunto reconocible, ubicá la misma en el panel, recargá y comprobá su ID y estado PENDING con S5 de database/demo-verification.sql. Intentá una dirección privada sin sesión. En el celular o a 390×844, repetí búsqueda → ficha → consulta. Escribí primero el mensaje, ingresá un email inválido y corregilo: deben conservarse el mensaje y el vehículo elegido. Dejá que mi compañero elija la unidad y el asunto. Dame un guion de dos minutos para reproducirlo y señalame dónde se ve el 201 sin mostrar cabeceras sensibles.

Antes del 13/11, comprobá la dependencia de correo con una cuenta existente de ensayo y una casilla controlada por el equipo. Usá E04 (POST /api/auth/forgot-password) y verificá recepción efectiva con quien tiene acceso a la bandeja. Si sólo se observó el 202, dejá la recepción pendiente y precisá qué falta verificar, sin pedir que peguemos tokens ni claves. La etapa 04 completa el cambio de contraseña desde la UI. Para la consulta presencial prepará también esta pregunta: «Mostramos el registro del primer administrador y las altas siguientes desde el panel. ¿Les sirve que demostremos ambos casos así?».
```

## 04 · Completar acceso, perfil y recuperación de contraseña

```text
Aplicá el acuerdo de docs/prompts-entrega-2.md. Completá E01 a E07 y E30 reutilizando lo que funciona en 03. El registro público admite sólo al primer administrador. El alta posterior se hace desde el panel con POST /api/admin/users. Validá nombre, apellido, correo, teléfono y contraseña según el contrato. Resolvé credenciales incorrectas, registro cerrado, correo duplicado, sesión expirada y logout real. El perfil usa GET/PATCH /api/users/me. Cambiar el correo requiere currentPassword y, si reauthenticationRequired es true, un nuevo login. Diferenciá una contraseña actual incorrecta de una sesión vencida.

Hacé usables las dos pantallas de recuperación. La solicitud devuelve un 202 genérico. El correo actual entrega un token de un solo uso, así que quien lo reciba debe saber dónde pegarlo con la nueva contraseña. Si hace falta, ajustá mínimamente el texto del correo y su prueba para describir el camino real en la interfaz. No expongas el token en logs o evidencias. Comprobá recepción en una casilla de ensayo controlada, cambio, rechazo del token reutilizado e ingreso con la nueva clave. Si falta SMTP, probá el circuito controlado y dejá la recepción real como pendiente con instrucciones para resolverla. Usá sólo cuentas de prueba para cambios de email o contraseña. Enseñame qué protegen React, el middleware y el service respectivamente.
```

## 05 · Administrar categorías

```text
Aplicá el acuerdo de docs/prompts-entrega-2.md. Implementá la gestión de categorías E08 a E12. El panel muestra todas. El catálogo obtiene las activas desde la API. Reutilizá el formulario de alta y edición, validá campos con los límites del backend y tratá conflictos por nombre duplicado o por vehículos asociados. Confirmá una eliminación indicando el nombre del registro. Una categoría con vehículos sigue protegida aunque las unidades estén inactivas.

Probá crear, modificar y eliminar una categoría temporal vacía. Comprobá desde el catálogo que el selector se actualiza. Probá el 409 al intentar eliminar una ocupada y verificá con S2/S3 que los datos siguen ahí. Ensayá el efecto de desactivar y reactivar una categoría con unidades temporales cuando estén disponibles en 06. Explicame por qué conviene mostrar el motivo del conflicto y en qué capa se comprueba la regla.
```

## 06 · Administrar vehículos y fotos

```text
Aplicá el acuerdo de docs/prompts-entrega-2.md. Implementá E15 a E21 conforme a la lámina 3. El panel lista y lee en /api/admin/vehicles. Las escrituras autenticadas usan /api/vehicles. Armá listado, alta, edición y borrado confirmado, con formulario compartido, categorías válidas y validación también del lado del cliente. Respetá los campos obligatorios de B4, el nombre derivado y el precio como cadena decimal con dos posiciones. La galería admite de 1 a 50 URLs HTTPS absolutas. La primera es principal. Omitir images en PATCH conserva la galería y enviarla reemplaza todo el conjunto en orden.

Dale dos controles claros al operador. «Publicación activa» llama a /:id/active y «Disponible» a /:id/availability. Creá una unidad temporal en una categoría temporal, editá precio y fotos y comprobá S3/S4 antes y después. Mostrá desde la vista pública que available=false deja visible la ficha y active=false la oculta. Verificá también el efecto de desactivar la categoría sin modificar el active individual. Reactivá para enviar una consulta vinculada. Al borrar sólo la unidad temporal, comprobá que sus fotos desaparecen y la consulta conserva su mensaje con vehicleId nulo. Mostrame cómo demostrar los dos controles, el ID que se usó y la tarjeta que reaparece al reactivar.
```

## 07 · Terminar la bandeja y la información institucional

```text
Aplicá el acuerdo de docs/prompts-entrega-2.md. Completá la bandeja E25 a E29 a partir de la vista de 03. Usá /api/queries para lecturas y acciones ADMIN con Bearer. Mostrá detalle, vehículo asociado cuando exista, filtro por estado, paginación, cambio explícito a PENDING, READ o ANSWERED y borrado confirmado. «Respondida» registra el estado y no envía un email. Probá también una consulta general y una que perdió el vínculo al borrarse la unidad.

Implementá el formulario institucional E22 a E24. Nombre del comercio, descripción, dirección, teléfono, email y horarios son requeridos. WhatsApp e Instagram son opcionales. GET /api/business obtiene el registro; POST o PATCH /api/admin/business crea o modifica según corresponda. La precarga ya tiene un registro. Probá edición y conflictos sin borrar ese registro para forzar el alta. Ensayá la creación en un escenario de prueba apto.

Cambiá un horario de demostración, recargá Contacto y el pie, y contrastá con S6. Pasá una consulta de pendiente a leída y respondida, recargá y contrastá con S5. Mostrame el ejemplo de «dato administrable»: cambié un horario en la app y ambas vistas lo tomaron sin tocar JSX.
```

## 08 · Pulir fotos, diseño y experiencia móvil

```text
Aplicá el acuerdo de docs/prompts-entrega-2.md. Revisá las cinco láminas del análisis, comparalas con la app que corre y corregí las diferencias que afectan identidad, legibilidad y manejo. Revisá fotos y textos de muestra: los 20 vehículos deben seguir precargados y cada imagen debe corresponder a la unidad o identificarse honestamente como ilustrativa. Priorizá material utilizable por el equipo, comprobá las URLs HTTPS desde el equipo de demo y prepará un reemplazo visual si falla la red. Conservá las imágenes como datos del vehículo en la API. Si el equipo todavía debe aportar una foto o confirmar la moneda, indicá exactamente qué falta. Quitá botones, filtros y redes sin destino real.

Probá en navegador a 1440×900 y 390×844, y que entre ambos tamaños no haya desbordes. Revisá grilla, menú público, filtros móviles, listado del panel, ficha, envío con teclado, foco visible, etiquetas, errores asociados y botones alcanzables. La información de estado se tiene que entender también por texto. Mostrá los seis casos de la lámina 5: carga, búsqueda vacía con acción de limpiar, error con reintento, éxito tras guardar, cancelar o confirmar borrado, y error por campo. Para reproducir una falla de red usá una condición temporal de prueba. Restaurá la conexión y repetí el caso normal. Devolveme diferencias concretas que corregiste, evidencias limpias y tres decisiones visuales que pueda defender por su efecto en el usuario.
```

## 09 · Probar la entrega completa y corregir fallos

```text
Aplicá el acuerdo de docs/prompts-entrega-2.md. Hacé la revisión integral de la entrega 2. Contrastá los requisitos con el sitio que se puede usar y el contrato H01 y E01 a E30. Para cada grupo indicá la pantalla, acción, evidencia y estado: verificado, falló o pendiente. Ejecutá el build y las pruebas pertinentes de ambos proyectos, usando los comandos que realmente existan. Ejercitá API y navegador con SQL Server. Seguí las precondiciones de docs/database-installation.md para las suites SQL. Agregá pruebas específicas sólo para regresiones que quedarían sin cubrir. Corregí dentro del alcance lo que falle y repetí cada caso.

Incluí validación de todos los formularios, móvil y escritorio, 401 en rutas privadas, 409 por categoría ocupada, 400/422 según módulo, caso vacío 200, borrado 204 y acceso público sin Bearer aun con una sesión ADMIN. Tomá S5 antes/después de crear una consulta distinguible, reiniciá el backend que levantaste en el entorno de ensayo y volvé a buscar el mismo ID. Comprobá con S8 que quedan al menos veinte precargas y relaciones válidas. Contrastá recuperación con la casilla y las dos sesiones de navegador con sus respectivos permisos. Si una dependencia no está disponible, informá prueba, error concreto y cómo reanudar. Mantené un único registro breve de evidencia en la documentación de la segunda entrega. Dame el resultado actual, sin reutilizar como prueba de hoy las cifras de septiembre.
```

## 10 · Preparar los dos proyectos y la documentación que recibe la profesora

```text
Aplicá el acuerdo de docs/prompts-entrega-2.md. Prepará localmente una versión entregable que coincida con el código verificado. Reuní las siete piezas del TPO: descripción funcional, modelo de datos, diagrama de navegación, manual de instalación, fuente frontend, fuente backend y script de creación de la base con su precarga. Reutilizá los documentos existentes. Preservá el carácter histórico de la primera entrega. El modelo debe coincidir con las tablas y asociaciones reales; el diagrama debe mostrar las rutas navegables de visitante, acceso, recuperación y ADMIN. En la descripción vinculá cada función principal con su pantalla y forma de verificarla.

Escribí un manual para alguien que recibe los dos proyectos en Windows: prerrequisitos, configuración por plantillas, scripts 001→002→003 para instalación nueva, 20 precargas, acceso inicial y existente, SMTP, dos terminales, comandos desde la carpeta correcta y comprobación de la primera consulta. Indicá que una base existente se conserva y que los USE de los scripts fijan el destino. Probá el manual en una copia limpia. Si falta un entorno SQL nuevo autorizado o una casilla, registrá exactamente hasta dónde se verificó.

Armá un paquete local con frontend y backend separados, manifiestos, lockfiles, documentación y SQL. Seleccioná los archivos entregables: excluí .env reales, credenciales, JWT, node_modules, temporales, esta guía de prompts y el material personal de ensayo. Entregale ese paquete a mi compañero para que lo abra en otra carpeta y siga únicamente el manual hasta enviar su primera consulta y encontrar el mismo ID en el panel. Marcá el ensayo con compañero como pendiente hasta que él comunique su resultado. Si necesitó una indicación externa, incorporala al manual, regenerá el paquete y repetí el paso desde la copia. Revisá el contenido abriendo el paquete y comprobá desde esa copia que están los comandos, las rutas y los archivos que cita el manual. Devolveme la ruta del paquete, un índice de las siete piezas, la evidencia de instalación y los pendientes. El envío por correo lo hace el equipo después de la revisión.
```

## 11 · Aprender qué mostrar y qué decir

```text
Aplicá el acuerdo de docs/prompts-entrega-2.md. Actuá como tutor de nuestro proyecto. Preparame una guía personal de defensa, separada del paquete docente, usando sólo pantallas, archivos, comandos y comportamientos que existan. Explicame React Router, componente, props, estado, API REST, JWT, rol ADMIN y persistencia con un ejemplo concreto de Tossi para cada uno. Trazá una consulta desde el botón hasta el registro en SQL y de vuelta hasta la bandeja. Mostrame los archivos reales en ese orden, con la función o línea relevante.

Dame un guion de práctica de 5 a 7 minutos con dos ventanas, DevTools y SQL. Para cada paso indicá qué clic hago, qué digo en una frase, qué resultado se ve y qué pregunta podría hacer la profesora. Incluí elegir la unidad en el momento, identificar la consulta, cambiar un precio, mostrar disponible frente a activo, abrir el componente compartido y repetir una acción en móvil. Prepará variantes cortas para demostrar 409, edición de horario, cierre de sesión y recuperación. Para dos expositores, proponé un relevo natural y que ambos sepan operar el recorrido completo. Cerrá con una hoja de repaso de una página, tres pedidos sorpresa y una forma de diagnosticar UI, API o SQL si algo falla. El tiempo es nuestro objetivo de ensayo. Empezá a guiarme por el primer paso y dejame a mí el teclado.
```

## 12 · Simulación oral interactiva

```text
Aplicá el acuerdo de docs/prompts-entrega-2.md. Hacé de profesora en la defensa de Tossi Motors. Usá la rúbrica y el proyecto real. Empezá pidiéndome UNA acción concreta en la aplicación o una explicación sobre el código. Esperá mi respuesta antes de mostrar la solución o de formular otra pregunta. Después decime qué parte pude demostrar, corregí cualquier error con referencia al archivo o a la pantalla y haceme una repregunta. Si sólo te cuento que algo funciona, pedime una evidencia observable. Si trabajo con mi compañero, alterná quién maneja y quién explica.

Mezclá casos de visitante, ADMIN, CSS responsive, componentes, seguridad, manejo de errores, datos persistidos y documentación. En algún momento pedime una operación no ensayada con una unidad o categoría que vos elijas entre las que haya. Si me trabo, dame una pista corta y dejame volver a intentarlo. Al terminar la práctica, evaluame por los tres criterios 40/40/20 como ejercicio, con dos cosas para corregir y la prueba que me conviene repetir. Ahora haceme sólo la primera consigna.
```

## R · Si se interrumpió una etapa o algo falla

```text
Aplicá el acuerdo de docs/prompts-entrega-2.md. Retomá la etapa cuyo número te indico en este mensaje. Inspeccioná archivos y reproducí el último fallo en la superficie correcta. Ubicá si está en UI, API, configuración o SQL. Si una escritura tuvo un resultado incierto, buscá primero el asunto o el ID antes de reintentar. Conservá los cambios válidos. Corregí la causa dentro del alcance, repetí la prueba y completá el criterio de cierre original. Si necesitás un dato que sólo yo tengo, explicá dónde lo ingreso localmente y qué prueba queda pendiente. Decime cómo puedo reproducir el resultado y explicarlo.
```

## D · Si la profesora pide una corrección

```text
Aplicá el acuerdo de docs/prompts-entrega-2.md. Voy a incluir en este mensaje la devolución textual de la profesora. Vinculala a un requisito y una pantalla concretos, reproducí el problema y hacé la corrección mínima para satisfacerla. Si la observación admite dos sentidos que cambiarían el resultado, mostrame la diferencia con un ejemplo y avanzá con lo que sea inequívoco. Probá el caso observado y un recorrido vecino. Actualizá la documentación que cambió, la evidencia y el paquete local de la etapa 10. Devolveme el antes y el después, dónde mostrarlo y una explicación de veinte segundos para la próxima revisión.
```

## Una práctica que podés hacer sin memorizar el guion

Cuando ya estén las etapas 03 y 06, pedile a tu compañero que elija un auto temporal y haga una consulta con un asunto nuevo. Tomá vos el teclado. Encontrá la consulta en la bandeja, mostrá el mismo ID en SQL y explicá por qué abrirla no cambia su estado. Después mostrá el auto como «No disponible» y abrí la ficha pública. Desactivá la publicación, recargá y mostrá que el visitante pierde acceso mientras el administrador conserva la unidad. Inviertan los roles y repitan con otro ID. Si pueden hacerlo con datos que eligió el otro y señalar en el código una tarjeta y una regla de permisos, ya tienen material concreto para responder preguntas sin recitar el proyecto.

**Referencias de trabajo.** [Plan y material de la cátedra](segunda-presentacion.md) · [Contrato con rutas y códigos](api-contract.md) · [Modelo de datos](data-model.md) · [Consultas SQL de demostración](../database/demo-verification.sql) · [Trazabilidad](traceability.md). La estructura de los prompts toma de OpenAI Docs la idea de indicar el resultado verificable y apuntar a las instrucciones relevantes de cada tarea. [Guía de OpenAI sobre prompts de trabajo](https://developers.openai.com/blog/rethinking-skills-and-prompts-for-gpt-6-astra)
