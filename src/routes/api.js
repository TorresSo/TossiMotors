const express = require('express');
const healthRoutes = require('./health-routes');

// Como routes/api.js en el ejemplo de la cátedra: reúne los routers de la API.
// app.js agrega el prefijo /api; cada módulo declara su ruta relativa.
module.exports = function createApiRoutes(getServices) {
  const router = express.Router();
  router.use(healthRoutes);
  router.use(require('./auth-routes')(getServices));
  router.use(require('./category-routes')(getServices));
  router.use(require('./vehicle-routes')(getServices));
  router.use(require('./query-routes')(getServices));
  router.use(require('./business-info-routes')(getServices));
  return router;
};
