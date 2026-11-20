# Tossi Motors — descripción funcional

La aplicación permite consultar un catálogo de vehículos y enviar consultas sin crear una cuenta. Un administrador puede gestionar publicaciones, categorías, consultas e información del comercio. El backend usa Node.js/Express y SQL Server; el frontend usa React/Vite. La primera entrega fue el backend; esta segunda entrega incorpora la interfaz sin reemplazar aquella evidencia histórica.

| Función | Pantalla | Cómo comprobarla |
|---|---|---|
| Información del comercio | Inicio, Nosotros, Contacto y pie | Cambiar un horario en `/admin/comercio`, recargar una página pública y comparar `dbo.BusinessInfo` (S6). |
| Catálogo y ficha | `/vehiculos`, `/vehiculos/:id` | Buscar por texto, categoría, condición o disponibilidad; abrir una ficha, volver y comprobar que los filtros persisten. Comparar con `dbo.Vehicles`, `dbo.VehicleImages` y `dbo.Categories` (S3/S4). |
| Consulta pública | `/contacto` y formulario de ficha | Enviar nombre, correo, asunto y mensaje; anotar el ID mostrado y encontrarlo como `PENDING` en la bandeja y `dbo.Queries` (S5). |
| Acceso y perfil | `/registro`, `/ingresar`, `/admin/perfil` | En una base sin usuarios, crear el primer ADMIN. Con usuarios existentes, ingresar con una cuenta válida. El panel exige sesión y las rutas API privadas exigen Bearer. Cerrar sesión revoca los JWT previos. |
| Recuperación | `/recuperar`, `/restablecer` | Con SMTP configurado, pedir el correo, usar el token recibido una sola vez y volver a ingresar. Un 202 sin recepción no completa la prueba. |
| Categorías | `/admin/categorias` | Crear, editar, activar/desactivar y borrar una categoría temporal vacía. Una categoría ocupada produce 409. El selector público sólo muestra activas. |
| Vehículos | `/admin/vehiculos`, `/admin/vehiculos/nuevo`, `/admin/vehiculos/:id` | Crear una unidad temporal con URL HTTPS, editar precio/galería, alternar publicación y disponibilidad, y comprobar catálogo/ficha. Borrar sólo la unidad temporal tras verificar su nombre e ID. |
| Bandeja | `/admin/consultas`, `/admin/consultas/:id` | Filtrar, abrir sin cambiar el estado, guardar `READ`/`ANSWERED` y comprobar S5. «Respondida» registra gestión, no envía correo. |

La precarga contiene 20 unidades ficticias, cuatro categorías y un registro institucional de simulación. Cada publicación tiene una fotografía ilustrativa del modelo, versión y año publicados, referida por `imageUrl` en la API y respaldada por una copia local para la exposición. Los seis 0 km se muestran con imágenes de salón o publicidad. Las fuentes figuran en el manifiesto de fotos; ninguna imagen representa la unidad exacta. El Golf de las cabeceras también es ilustrativo. Para esta simulación, los precios se muestran en pesos argentinos. La tarjeta del usado muestra su kilometraje.

Las rutas API están implementadas en `backend/src/routes/`. Consultas de demostración S1–S8: `database/demo-verification.sql`. El registro de la revisión de la laptop permanece en el repositorio de trabajo y no forma parte de este paquete docente.
