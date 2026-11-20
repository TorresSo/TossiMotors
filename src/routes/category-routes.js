const { Router } = require('express');
const authenticate = require('../middlewares/authenticate');
const authorize = require('../middlewares/authorize');
const { validate } = require('../validators/categories');
const controller = require('../controllers/category-controller');
module.exports = function categoryRoutes(getServices) {
  const router = Router();
  const services = (req, res, next) => { req.services = getServices(); next(); };
  const admin = [services, authenticate, authorize('ADMIN')];
  router.use(['/categories', '/admin/categories'], (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  router.get('/categories', validate('list'), services, controller.listPublic);
  router.get('/admin/categories', ...admin, validate('list'), controller.listAdmin);
  router.post('/admin/categories', ...admin, validate('create'), controller.create);
  router.patch('/admin/categories/:id', ...admin, validate('patch'), controller.update);
  router.delete('/admin/categories/:id', ...admin, validate('delete'), controller.delete);
  return router;
};
