# Etapa 08 — Fotos, diseño y experiencia móvil

20/11/2026. Se revisaron las cinco láminas de `docs/segunda-presentacion.md` contra la aplicación local. Backend, contrato y esquema sin cambios. No se inició la etapa 09.

## Correcciones y decisiones visuales

1. Las cabeceras interiores dependían de una foto remota. Ahora usan el Golf bajo lluvia guardado en `frontend/src/assets/golf-rain-hero.png`, ya presente en Inicio. **Decisión:** una imagen local conserva la identidad y la legibilidad del título si falla internet. El rótulo «Fotografía ilustrativa» evita presentarla como una unidad del stock.
2. Las tarjetas y fichas de la precarga mostraban un dibujo local con el texto «Fotografía de la unidad pendiente», pero el nombre accesible decía sólo «Fotografía no disponible». Ahora ambos distinguen el marcador pendiente de una URL que falla. **Decisión:** expresar el estado en texto permite entenderlo sin depender del dibujo ni del color.
3. El listado ADMIN mostraba precios crudos como `40500000.00` y la imagen quedaba centrada verticalmente junto a varias líneas en móvil. Ahora usa el mismo formato de importe que el catálogo y alinea la imagen arriba a 560 px o menos. **Decisión:** formato y alineación consistentes facilitan comparar unidades en una pantalla estrecha.

Los filtros, botones y enlaces visibles tienen acciones reales. WhatsApp e Instagram se muestran sólo como texto cuando la API trae un valor; no se inventan enlaces a redes. Las imágenes de vehículos siguen siendo datos `imageUrl` de la API; el dibujo local se muestra cuando la URL es un marcador o no carga.

## Evidencia en esta laptop

- SQL Server `TossiMotors_tpo_test`: 20 vehículos precargados, 20 URL de imagen distintas y todas HTTPS. Las 20 respondieron HTTP 200 desde esta laptop con `HEAD`, pero apuntan a `placehold.co`; **ninguna es una foto verificada de su unidad**. La interfaz no descarga esos marcadores y muestra el reemplazo local con etiqueta explícita. El equipo debe aportar **una foto identificable para cada una de las 20 unidades**, alojada en HTTPS y cargada mediante el panel. También debe confirmar la **moneda comercial**; mientras tanto los importes se muestran sin símbolo ni afirmación de moneda.
- Navegador: Inicio a 1440×900 y 390×844; catálogo, ficha y listado ADMIN a 390×844; formulario ADMIN a 390×844; catálogo y formulario ADMIN medidos además a 520, 760, 768, 900, 1024 y 1440 px. En todos esos anchos `document.documentElement.scrollWidth <= innerWidth`, sin desborde horizontal. El menú móvil abre y cierra; los filtros se despliegan, buscan y se limpian. Los botones quedan alcanzables. Se comprobó foco por teclado del mensaje al botón Enviar y el estilo global `:focus-visible`.
- Seis estados de la lámina 5: **carga** observada al abrir catálogo/ficha; **vacío** con búsqueda inexistente, 0 resultados y Limpiar filtros; **error y reintento** al detener temporalmente el backend, seguido de recuperación de categorías y 20 unidades tras reiniciarlo; **éxito** al guardar un cambio en el vehículo temporal #23 y al enviar la consulta temporal #5; **cancelar borrado** mostró nombre e ID y conservó la unidad; **error por campo** en consulta vacía mostró alertas asociadas mediante `aria-describedby` y `aria-invalid`. Los estados de publicación y disponibilidad se expresan también por texto.
- Se cerró la sesión de prueba. Se eliminaron exclusivamente la consulta #5, el vehículo #23 y el ADMIN temporal. Conteos finales: 20 vehículos, 4 categorías, 0 usuarios y 0 consultas. La API `/api/health` volvió a HTTP 200 tras la prueba de red.
- `npm.cmd --prefix frontend test`: 10 pruebas Node + 34 React/jsdom aprobadas. `npm.cmd --prefix frontend run build`: aprobado. No se modificó backend.

## Para la demo

Abrí `http://127.0.0.1:5173` con backend en el puerto 3000. El Golf es ilustrativo y local; el catálogo muestra 20 unidades con fotografía pendiente. Sustituí cada URL de `placehold.co` por una foto que corresponda a esa unidad y volvé a verificar las 20 HTTPS desde el equipo de exposición. Definí la moneda con el equipo antes de colocar un símbolo en la interfaz. La recepción SMTP real continúa pendiente de su casilla y no se acredita en esta etapa.
