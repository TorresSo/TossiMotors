# Primera entrega: checklist y demostración

Preparación del 24/09/2026 para la primera entrega del 25/09/2026. H01 y E01–E30 implementados. Se preservó `TossiMotors`: la instalación y las escrituras de prueba se hicieron únicamente en la base separada `TossiMotors_tpo_test`, creada y autorizada posteriormente por el usuario.

Referencias: [instalación](../README.md), [SQL](database-installation.md), [endpoints](api-endpoints.md), [contrato](api-contract.md), [modelo](data-model.md), [trazabilidad](traceability.md), [arquitectura](architecture-explanation.md).

## 1. Estado de cada requisito obligatorio

Cumplido significa evidencia suficiente para el requisito indicado. Parcialmente cumplido identifica implementación/pruebas existentes con una verificación real pendiente. No se marca la entrega integral como aprobada por tests con persistencia sustituida.

| Requisito | Estado | Evidencia / pendiente |
|---|---|---|
| npm install limpio | Cumplido | 449 paquetes instalados en una copia sin node_modules; lockfile sin cambios; bcrypt funcional y suite ejecutada con esa instalación. |
| Variables en .env.example | Cumplido | SQL, host/puerto, JWT y SMTP documentados; secretos vacíos. |
| Crear base mediante SQL | Cumplido | 001/002/003 aplicados en orden mediante copias dirigidas a `TossiMotors_tpo_test`; siete tablas, seed y `test:sql` aprobados. |
| Al menos 20 vehículos | Cumplido | SELECT y GET reales: 20 precargas, 20 imágenes, 4 categorías; cero inconsistencias S8. |
| Inicio del servidor | Cumplido | npm start conecta mediante Sequelize/tedious y escucha en 127.0.0.1:3000. |
| Health | Cumplido | GET /api/health real: 200, status=ok. |
| Autenticación | Parcialmente cumplido | Suite SQL HTTP 1/1: primer ADMIN, login, permisos y persistencia. Recepción SMTP real pendiente. |
| Perfil | Cumplido | GET/PATCH y revocación comprobados en HTTP y suite SQL de autenticación. |
| Categorías | Cumplido | Suite SQL HTTP 2/2: CRUD, unicidad concurrente, visibilidad y FK reales. |
| Vehículos | Cumplido | Suite SQL HTTP 3/3: CRUD, precio, filtros, visibilidad, FK y rollback reales. |
| Imágenes | Cumplido | 20 imágenes precargadas; reemplazo y rollback reales; URLs inválidas rechazadas. |
| Información institucional | Cumplido | Suite SQL HTTP de contacto 3/3: singleton, edición y reconexión reales. |
| Consultas | Cumplido | Suite SQL HTTP de contacto 3/3: creación, estados y SET NULL reales. |
| Permisos públicos y ADMIN | Cumplido | 21 operaciones privadas rechazan JWT ausente/inválido/revocado y rol insuficiente en tests; comprobaciones 401 reales y lecturas públicas 200. |
| Validaciones | Cumplido | Suites de módulos; GET real con page=0 devuelve 422; URL mal codificada 400; URL de imagen abreviada 422 antes de transacción. |
| Manejo de errores | Cumplido | Middleware central, códigos y respuestas sin internos; 404/400/401/422 reales y 413/415/429/500/503 cubiertos en pruebas. |
| Pruebas completas, incluido SQL | Cumplido | Suite ordinaria 318/318; cuatro suites SQL HTTP 9/9; `test:sql` pasa precarga, 12 rechazos físicos y equivalencia de 69 columnas. |
| Documentación/endpoints/modelos/SQL | Cumplido | 31 operaciones contrastadas; 69 columnas, 4 FK y 34 CHECK verificados mediante lectura; docs actualizadas. |
| Secretos/archivos innecesarios en Git | Parcialmente cumplido | Plantillas/exports sin secretos; ignore de .env/node_modules/temporales. No existe .git: índice/historial no verificables. |
| Recuperación con recepción de correo | Faltante | Adaptador y lógica implementados/probados; SMTP local vacío, sin recepción real. |
| Recorrido Postman real antes/después | Parcialmente cumplido | JSON de 31 operaciones, 52 solicitudes/ejemplos y captura JWT/IDs; dos recorridos con adaptador pasan. Falta ejecutar la colección manualmente en Postman. |

## 2. Artefactos de entrega

- [x] Backend por capas, scripts SQL y precarga.
- [x] README con instalación paso a paso.
- [x] docs/api-endpoints.md, database-installation.md, architecture-explanation.md.
- [x] Checklist y trazabilidad actuales.
- [x] postman/TossiMotors.postman_collection.json: 31 operaciones, 52 solicitudes con ejemplos sintéticos.
- [x] postman/TossiMotors.local.postman_environment.json sin secretos; JWT/IDs automáticos.
- [x] database/demo-verification.sql con S1–S8 de lectura.
- [x] Ensayo de instalación SQL nueva y pruebas reales de escrituras en base separada.
- [ ] Recepción SMTP y recorrido manual completo.
- [ ] Revisión de índice/historial Git en el checkout original.

## 3. Resultados de verificación local

- Node 24.19.0 / npm 11.17.0. `npm install --no-audit --no-fund` con caché temporal: 449 paquetes; package-lock idéntico. Los intentos restringidos dieron EPERM; la instalación autorizada fuera de esa restricción pasó. Avisos de deprecación de dottie/glob y scripts de instalación pendientes; bcrypt hash/compare real funcionó sin habilitar scripts adicionales.
- `npm run check`: correcto.
- `npm test`: **318 aprobadas, 9 omitidas, 327 totales; 16 suites aprobadas y 4 omitidas; 0 snapshots**. El primer intento de exportar un informe JSON falló por EPERM después de pasar todos los tests; se repitió sin ese archivo para comprobar salida correcta.
- `npm audit --json`: **0 vulnerabilidades** al consultar el registro en esta revisión. El intento de red restringido falló; la consulta autorizada pasó. No se cambiaron versiones.
- `npm run db:check`: conexión correcta. `npm start`: inicio correcto; advertencia esperada de SMTP no configurado.
- Arranque con dependencias de la copia limpia y reinicio completo del proceso: cuatro respuestas de lectura (health/categorías/20 vehículos/institucional) idénticas antes/después. Procesos temporales detenidos. No demuestra persistencia de escrituras nuevas: D10 integral sigue pendiente.
- GET reales 200: health, categories (4), vehicles?limit=100 (20), vehicles/1 (una imagen), business (id=1).
- GET reales 401: users/me, admin/categories, admin/vehicles, queries, sin JWT. Ruta desconocida: 404; URL mal codificada: 400 INVALID_URL; page=0 y query inesperada en health: 422.
- SELECT reales por Sequelize: 20 vehículos y 20 precargas identificables; 20 imágenes, 4 categorías, 1 BusinessInfo, 1 usuario, 0 consultas. Cero vehículos sin imagen/principal/categoría y cero referencias rotas. 69 columnas en siete modelos coinciden (tipo, longitud, precisión, nulabilidad e identidad); cuatro FK y 34 CHECK habilitados/confiables.
- sqlcmd/Windows: SELECT vehicleCount=20. El cliente ODBC falló dentro de la restricción; la misma lectura autorizada fuera de ella pasó. La instancia informa IsIntegratedSecurityOnly=0; no se cambió su autenticación.
- Revisión de 186 archivos entregables: los valores configurados de DB_PASSWORD y JWT_SECRET no aparecen en ellos; .env/temporales/dependencias excluidos del conjunto. Environment Postman y .env.example sin secretos reales. 127 enlaces locales (incluidas anclas) válidos. No certifica historial Git ni ausencia universal de cualquier secreto desconocido.
- En `TossiMotors_tpo_test`: 001/002/003 aplicados en orden; suites SQL HTTP auth 1/1, categorías 2/2, vehículos 3/3 y contacto 3/3; `test:sql` pasó precarga, 12 rechazos, cascadas, SET NULL, rollback y 69 columnas/7 modelos. La suite ordinaria sigue omitiendo estas 9 pruebas por diseño.
- **No ejecutado:** envío SMTP ni Runner Postman manual. No se escribió en `TossiMotors`.

La recuperación usa transporte controlado en tests. Los 52 ejemplos Postman son datos sintéticos, no capturas de SQL real. Las transacciones y restricciones también se verificaron sobre SQL Server en la base de prueba. No se sustituyó SQL Server por SQLite.

## 4. Recorrido D0–D10

Recorrido futuro **sólo en una base separada ya autorizada**. Antes de cada escritura, ejecutar el SELECT correspondiente de [demo-verification.sql](../database/demo-verification.sql); después repetir por el ID retornado. No eliminar precargas para crear escenarios.

| Paso | Acción | Evidencia esperada |
|---|---|---|
| D0 | Instalar y mostrar esquema/precarga. | 001→002→003, S8 con >=20 vehículos y cero inconsistencias. |
| D1 | E01/E02, E06/E07, E30. | Primer ADMIN 201, segundo registro público 409, login/JWT y perfil; S1 antes/después. E30 deja usuario permanente. |
| D2 | E08–E11. | Categoría temporal creada/editada, listas pública/ADMIN; S2. |
| D3 | E17/E18, E13–E16. | Vehículo/galería, precio, filtros/orden; S3/S4, una principal. |
| D4 | E19/E20 y estado de categoría. | Oculto público 404; ADMIN 200; available=false sigue publicado; S2/S3. Restaurar categoría. |
| D5 | E22/E23/E24. | Con seed: GET 200, POST 409, PATCH 200. POST 201 requiere otra base sin institucional; S6. |
| D6 | E25–E28. | Consulta general y vinculada, PENDING/READ/ANSWERED; GET no modifica estado; S5. |
| D7 | Negativos de sección 5. | HTTP uniforme y datos intactos antes/después. |
| D8 | E21, E29, E12. | Borrar sólo vehículo temporal: imágenes desaparecen, consulta conserva mensaje con vehicleId NULL; mostrar S3/S4/S5 antes de borrar consultas y categoría temporal. |
| D9 | E03, JWT anterior, E02, E04/correo/E05. | Logout real, correo recibido, token único y contraseña anterior inválida; S1/S7 sin hashes. |
| D10 | Reiniciar proceso y leer datos escritos en el ensayo. | Misma información persistida; S8 final conserva precargas y no tiene inconsistencias. |

## 5. Casos negativos mínimos

| Caso | HTTP esperado |
|---|---|
| ADMIN sin JWT, JWT inválido/vencido/revocado | 401 |
| Identidad sin rol ADMIN (prueba controlada, no nuevo rol SQL) | 403 |
| Segundo registro público, email/categoría duplicados, categoría ocupada | 409 |
| Body incorrecto/campo reservado/PATCH vacío | 400 consultas/institucional; 422 otros módulos |
| JSON mal formado / URL mal codificada | 400 |
| Content-Type incorrecto / cuerpo excesivo | 415 / 413 |
| Recurso inexistente o vehículo oculto al público | 404 |
| Categoría inexistente / inactiva para nueva asignación | 422 / 409 |
| Imagen sin https:// absoluto o con credenciales | 422 |
| Recuperación inválida/vencida/usada | 400 |
| Límite de intentos excedido | 429 |

Cada rechazo debe conservar filas/relaciones. Ver detalles en [contrato](api-contract.md); no se modifica el dominio para fabricar un usuario CLIENTE.

## 6. Preparación de Postman

1. Importar los dos JSON canónicos y seleccionar environment. Configurar baseUrl y credenciales sólo localmente.
2. H01 genera runId y limpia IDs/JWT previos. No repetirlo después de un error sin guardar los IDs necesarios para limpiar filas propias.
3. Por defecto hay ADMIN e institucional: mantener flags en false. Sólo una base sin usuarios admite runInitialRegistration; sólo una sin institucional admite runBusinessCreate. Los flags vuelven a false tras éxito.
4. E02 guarda token; altas guardan IDs. Carpetas 00–08: 47 solicitudes con escenario existente; el escenario de tests con usuario/institucional vacíos ejecuta 49. No es una prueba de sólo lectura.
5. E07/E24 reenvían teléfonos leídos; modificar localmente para demostrar un cambio visible. Logout revoca sesiones de esa cuenta.
6. E30 es opcional y deja otro ADMIN. Carpeta 09 requiere SMTP, obtención manual de resetToken y nueva contraseña; actualizar adminPassword después del reset.
7. Limpiar exclusivamente datos temporales del recorrido después de mostrar SET NULL. Vaciar contraseñas/tokens antes de exportar.

## 7. Tareas manuales pendientes

1. Configurar SMTP/casilla y comprobar recuperación real; un 202 no alcanza.
2. Ejecutar el recorrido en la app Postman contra `TossiMotors_tpo_test` y guardar capturas HTTP/SELECT antes/después sin datos sensibles. Ya tiene precarga y BusinessInfo; el primer ADMIN todavía se puede registrar si Users sigue vacío.
3. Reiniciar la API después de crear datos temporales por Postman y comprobar que persisten; limpiar sólo las filas propias del recorrido.
4. Recuperar el checkout Git original y revisar archivos rastreados/historial; no subir .env, node_modules, temporales ni exports locales con secretos.
5. Acordar moneda y sustituir placeholders por fotos verificadas cuando corresponda. La corrección de UML externos ya identificada queda registrada en [fuentes](source-map.md).

Sin push, deploy ni cambios de frontend. No se agregaron funcionalidades nuevas.

## 8. Git y resumen de cambios

`git status --short` devuelve `fatal: not a git repository (or any of the parent directories): .git`. `git diff --stat` tampoco está disponible sin repositorio. No se creó .git; no se puede certificar qué archivos están rastreados ni comparar con un commit. El inventario siguiente describe las ediciones realizadas en esta sesión, no un diff del historial.

| Grupo | Archivos | Cambio |
|---|---|---|
| Nuevos (4) | docs/api-endpoints.md, docs/database-installation.md, docs/architecture-explanation.md, tests/sql-test-guards.test.js | Manuales de entrega y regresiones de destinos SQL inseguros. |
| Entorno (2) | .env.example, .gitignore | Aclaraciones SQL/JWT/SMTP y exclusión de metadatos locales .postman. |
| Documentación actualizada (11) | README.md; docs/first-delivery-checklist.md, backend-plan.md, authentication.md, vehicles.md, data-model.md, api-contract.md, traceability.md, source-map.md, catedra-adaptation.md; security_best_practices_report.md | Estado real, comandos seguros, trazabilidad y referencias; informe anterior conserva carácter histórico. |
| Postman (2) | postman/TossiMotors.postman_collection.json, postman/TossiMotors.local.postman_environment.json | 52 ejemplos de respuesta sintéticos y descripción de variables; captura JWT existente conservada. |
| Correcciones (6) | src/services/vehicle-rules.js, src/models/Vehicle.model.js, src/repositories/vehicle-repository.js, scripts/test-sql.js, tests/sql/constraints.sql, tests/vehicle-repository.test.js | HTTPS absoluto, edición parcial de vehículos, timestamps al reemplazar imágenes y destino de prueba explícito. |
| Tests ampliados (3) | tests/models.test.js, tests/vehicles.test.js, tests/postman.test.js | Regresiones de imagen y comprobación de tabla/variables/ejemplos Postman. |

No se cambiaron versiones de dependencias, package-lock, los tres scripts de instalación ni el esquema físico. Las copias de instalación y comprobaciones temporales quedaron fuera de los archivos de entrega; .tmp está ignorado.
