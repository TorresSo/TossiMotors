const { Router } = require('express');
const controller = require('../controllers/auth-controller');
const userController = require('../controllers/user-controller');
const validate = require('../validators/auth');
const authenticate = require('../middlewares/authenticate');
const authorize = require('../middlewares/authorize');
const limit = require('../middlewares/auth-rate-limit');

module.exports = function authRoutes(getServices) {
  const router = Router();
  const services = (req, res, next) => { req.services = getServices(); next(); };
  const privateRoute = [services, authenticate, authorize('ADMIN')];
  const noStore = (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); };
  router.use(['/auth', '/users', '/admin/users'], noStore);
  router.post('/auth/register', limit(10, 60 * 60 * 1000), validate.register(), services, controller.register);
  router.post('/auth/login', limit(10), validate.login(), services, controller.login);
  router.post('/auth/logout', ...privateRoute, validate.empty(), controller.logout);
  router.post('/auth/forgot-password', limit(5), validate.forgot(), services, controller.forgotPassword);
  router.post('/auth/reset-password', limit(10), validate.reset(), services, controller.resetPassword);
  router.get('/users/me', ...privateRoute, validate.empty(), userController.getMe);
  router.patch('/users/me', limit(30), ...privateRoute, validate.profile(), userController.updateMe);
  router.post('/admin/users', limit(10, 60 * 60 * 1000), ...privateRoute, validate.register(), controller.createAdmin);
  return router;
};
