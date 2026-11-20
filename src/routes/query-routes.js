const { Router } = require('express');
const authenticate = require('../middlewares/authenticate');
const authorize = require('../middlewares/authorize');
const { validate } = require('../validators/queries');
const controller = require('../controllers/query-controller');
module.exports = function queryRoutes(getServices) {
  const router = Router();
  const services = (req, res, next) => { req.services = getServices(); next(); };
  const admin = [services, authenticate, authorize('ADMIN')];
  router.use('/queries', (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  router.post('/queries', services, validate('create'), controller.create);
  router.get('/queries', ...admin, validate('list'), controller.list);
  router.get('/queries/:id', ...admin, validate('get'), controller.get);
  router.patch('/queries/:id/status', ...admin, validate('status'), controller.updateStatus);
  router.delete('/queries/:id', ...admin, validate('delete'), controller.delete);
  return router;
};
