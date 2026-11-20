# Tossi Motors

Tossi Motors es una plataforma para una concesionaria. La primera entrega comprende únicamente backend y base de datos: demostrar endpoints, respuestas HTTP y cambios persistidos en SQL Server mediante verificaciones antes y después.

## Reglas de trabajo

- Stack: Node.js, Express, JavaScript CommonJS, SQL Server, Sequelize y tedious.
- Arquitectura: Route -> Middleware -> Controller -> Service -> Repository -> Model.
- Los controllers traducen HTTP y llaman a services; no contienen reglas de negocio.
- Los services contienen reglas de negocio y no conocen `req` ni `res`.
- Los repositories concentran las consultas a Sequelize.
- Debe existir una única configuración e instancia compartida de conexión a Sequelize.
- Los modelos, asociaciones y restricciones deben coincidir con el script SQL que crea físicamente la base.
- Está prohibido usar `sequelize.sync({ force: true })` o alteración automática del esquema como mecanismo de entrega.
- No guardar secretos, archivos `.env` ni `node_modules` en Git. Sólo se permite una plantilla `.env.example` sin secretos reales.
- Validar las entradas antes del controller; comprobar las reglas de negocio en services.
- Los errores deben pasar por un middleware centralizado y no exponer detalles internos ni secretos.
- Las rutas administrativas requieren autenticación y rol `ADMIN`. El registro público sólo crea al primer administrador; las altas posteriores requieren un administrador autenticado.
- Después de cada cambio, ejecutar las pruebas relacionadas y corregir los fallos provocados por el cambio. Para cambios exclusivamente documentales, verificar enlaces, referencias y consistencia; si todavía no hay pruebas ejecutables, informarlo sin afirmar que se ejecutaron.
- No hacer push, deploy ni cambios de frontend sin solicitud explícita.
- Consultar `docs/data-model.md` cuando cambie la base y `docs/api-contract.md` cuando cambien endpoints; mantener ambos coherentes con la implementación y actualizar la trazabilidad.
- Respetar el alcance de la fase solicitado por el usuario. No avanzar a implementación por el solo hecho de que esté documentada.

## Documentación

- Fuentes y prioridad: `docs/source-map.md`.
- Alcance, arquitectura y fases: `docs/backend-plan.md`.
- Requisitos, pruebas y demostración: `docs/traceability.md` y `docs/first-delivery-checklist.md`.
