# Tossi Motors — segunda entrega

Para clonar el repositorio, abrí primero [Instalar desde GitHub](entrega-github.md). En el ZIP, abrí [el manual de instalación](entrega-2-manual-instalacion.md). El ZIP contiene proyectos separados en `backend/` y `frontend/`; en GitHub el backend está en la raíz y el frontend en `frontend/`. Ambos incluyen `database/` y `docs/`. No incluyen `.env`, usuarios, contraseñas, tokens, dependencias instaladas ni datos de la laptop de ensayo.

| Pieza del TPO | Archivo o carpeta |
|---|---|
| 1. Descripción funcional | `docs/entrega-2-descripcion-funcional.md` |
| 2. Modelo de datos | `docs/entrega-2-modelo-de-datos.md` y esquema físico `database/002-schema.sql` |
| 3. Diagrama de navegación | `docs/entrega-2-navegacion.md` |
| 4. Manual de instalación | GitHub: `docs/entrega-github.md`; ZIP: `docs/entrega-2-manual-instalacion.md` |
| 5. Fuente frontend | `frontend/src/`, `frontend/public/cars/`, `frontend/package.json`, `frontend/package-lock.json`, `frontend/.env.example` |
| 6. Fuente backend | GitHub: `src/`, `package.json`, `package-lock.json`, `.env.example` en la raíz; ZIP: esos archivos dentro de `backend/` |
| 7. Creación y precarga SQL | `database/001-create-database.sql` → `database/002-schema.sql` → `database/003-seed.sql` |

`database/demo-verification.sql` contiene lecturas S1–S8; `postman/` en GitHub (`backend/postman/` en ZIP) aporta la colección y un entorno sin credenciales. La primera entrega del backend se conserva como antecedente histórico en el repositorio del proyecto. Esta carpeta es la versión preparada para la segunda entrega y no sustituye aquella evidencia.

**Estado de demostración:** hay veinte fotos ilustrativas del modelo y año publicados, con fuentes y copia local; los seis 0 km usan imágenes de salón o publicidad. No son fotos de cada unidad concreta. Los precios ficticios se muestran en pesos argentinos. Sigue pendiente configurar SMTP con una casilla de ensayo y recibir el resultado de instalación de un compañero en otro equipo.
