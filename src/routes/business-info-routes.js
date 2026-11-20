const { Router } = require('express');
const authenticate = require('../middlewares/authenticate');
const authorize = require('../middlewares/authorize');
const { validate } = require('../validators/business-info');
const controller = require('../controllers/business-info-controller');
module.exports = function businessInfoRoutes(getServices) {
  const router = Router();
  const services = (req, res, next) => { req.services = getServices(); next(); };
  const admin = [services, authenticate, authorize('ADMIN')];
  router.use(['/business', '/admin/business'], (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  router.get('/business', services, validate('get'), controller.get);
  router.post('/admin/business', ...admin, validate('create'), controller.create);
  router.patch('/admin/business', ...admin, validate('patch'), controller.update);
  return router;
};
