const { Router } = require('express');
const authenticate = require('../middlewares/authenticate');
const authorize = require('../middlewares/authorize');
const { validate } = require('../validators/vehicles');
const controller = require('../controllers/vehicle-controller');

module.exports = function vehicleRoutes(getServices) {
  const router = Router();
  const services = (req, res, next) => { req.services = getServices(); next(); };
  const optionalAuth = (req, res, next) => req.get('authorization') === undefined ? next() : authenticate(req, res, next);
  const admin = [services, authenticate, authorize('ADMIN')];
  // La representación depende del JWT: no guardar vistas administrativas en cachés.
  router.use(['/vehicles', '/admin/vehicles'], (req, res, next) => { res.set('Cache-Control', 'no-store'); res.vary('Authorization'); next(); });
  router.get('/vehicles', services, optionalAuth, validate('list'), controller.list);
  router.get('/vehicles/:id', services, optionalAuth, validate('detail'), controller.get);
  router.get('/admin/vehicles', ...admin, validate('list'), controller.list);
  router.get('/admin/vehicles/:id', ...admin, validate('detail'), controller.get);
  router.post('/vehicles', ...admin, validate('create'), controller.create);
  router.patch('/vehicles/:id', ...admin, validate('patch'), controller.update);
  router.patch('/vehicles/:id/active', ...admin, validate('active'), controller.update);
  router.patch('/vehicles/:id/availability', ...admin, validate('available'), controller.update);
  router.delete('/vehicles/:id', ...admin, validate('delete'), controller.delete);
  return router;
};
