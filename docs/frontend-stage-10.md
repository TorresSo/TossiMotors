# Etapa 10 — Paquete local de la segunda entrega

20/11/2026. Se preparó `outputs/TossiMotors-entrega-2-revisado.zip` fuera del repositorio. Contiene proyectos separados `backend/` y `frontend/`, `database/` y `docs/`; no se inició la etapa 11. El usuario indicó que compartirá el ZIP con su compañero.

## Índice de las siete piezas

| Pieza | Archivo dentro del ZIP |
|---|---|
| Descripción funcional | `docs/entrega-2-descripcion-funcional.md` |
| Modelo de datos | `docs/entrega-2-modelo-de-datos.md`; esquema `database/002-schema.sql` |
| Diagrama de navegación | `docs/entrega-2-navegacion.md` |
| Manual de instalación | `docs/entrega-2-manual-instalacion.md` |
| Fuente frontend | `frontend/src/`, manifiesto, lockfile, Vite/Vitest y plantilla pública |
| Fuente backend | `backend/src/`, manifiesto, lockfile, scripts, pruebas y plantilla sin secretos |
| Creación y precarga SQL | `database/001-create-database.sql` → `002-schema.sql` → `003-seed.sql` |

Incluye `database/demo-verification.sql` y la colección Postman con entorno sin credenciales en `backend/postman/`. El primer entregable del backend permanece en el historial del proyecto; no se reescribió como si se hubiera probado hoy.

## Prueba desde copia limpia

- Se extrajo el ZIP y se comprobó que contiene 21 rutas esenciales del índice y manual, entre ellas ambos lockfiles, `frontend/vitest.config.js`, imagen local, scripts SQL y plantillas. Hay 163 archivos y ningún `.env` real, `node_modules`, `dist`, prompt ni documento personal de ensayo.
- La primera extracción detectó dos omisiones del empaquetado, no del código: faltaban `frontend/vitest.config.js` y archivos que usa `backend/tests/postman.test.js`. Se incorporaron la configuración, la colección y una tabla de 31 rutas; se repitieron las pruebas y se regeneró el ZIP revisado. El ZIP inicial se retiró para evitar confusiones.
- En la copia corregida: `npm.cmd ci` en ambos proyectos aprobó; `npm.cmd run check` backend aprobó; `npm.cmd test -- --silent` backend pasó **320** pruebas (9 integraciones optativas omitidas); `npm.cmd test` frontend pasó **44**; `npm.cmd run build` frontend aprobó. `db:check` conectó desde esa copia a `TossiMotors_tpo_test` inyectando la configuración local existente al proceso, sin copiar `.env` al paquete.
- Se extrajo el ZIP final de nuevo. Las 21 rutas requeridas estaban presentes y 150 archivos de código/configuración coincidieron por SHA-256 con la copia que pasó las pruebas. El ZIP contiene 164 entradas y no incluye nombres prohibidos. El manual, el índice y las rutas dentro del ZIP coinciden.
- `npm ci` del backend informó **24 avisos de auditoría** (21 moderados, 3 altos) sobre dependencias fijadas. No se modificaron versiones en el paquete verificado; requieren revisión antes de uso productivo. `npm ci` del frontend informó 0 avisos.

## Límites y pendientes

- `DB_ID('TossiMotors')` devolvió NULL y `TossiMotors_tpo_test` existe con la precarga. No se creó una base nueva ni se ejecutó 001→003: falta un destino SQL nuevo autorizado para completar ese tramo del manual en una instalación desde cero. Se verificaron archivos, comandos, dependencias, tests, build y conexión contra la base de ensayo autorizada.
- `SMTP_HOST` sigue vacío en esta laptop; falta una casilla de prueba y comprobar recepción real. El catálogo tiene 20 fotos ilustrativas del modelo y año, pero no fotografías de cada unidad concreta. Los precios de la simulación se expresan en pesos argentinos.
- El compañero todavía debe descomprimir el ZIP en **otra carpeta/equipo**, seguir únicamente `docs/entrega-2-manual-instalacion.md`, enviar su primera consulta y encontrar el mismo ID en el panel y SQL. Su resultado no se acredita hasta que lo comunique. Si necesita una aclaración fuera del manual, corregir el manual, regenerar el ZIP y repetir desde una copia limpia.
- El equipo comparte el ZIP y realiza cualquier envío por correo después de revisarlo; no se enviaron mensajes ni archivos desde Codex.
