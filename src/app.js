const express = require('express');
const helmet = require('helmet');
const { randomUUID } = require('node:crypto');
const createApiRoutes = require('./routes/api');
const notFound = require('./middlewares/not-found');
const errorHandler = require('./middlewares/error-handler');
const AppError = require('./errors/app-error');

function createApp({ getServices = require('./container').getServices } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    req.requestId = randomUUID();
    res.setHeader('X-Request-Id', req.requestId);
    next();
  });
  app.use(helmet());
  app.use((req, res, next) => {
    const hasBody = req.headers['transfer-encoding'] || Number(req.headers['content-length']) > 0;
    if (hasBody && !req.is('application/json')) {
      return next(new AppError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Se requiere application/json.'));
    }
    next();
  });
  app.use(express.json({ limit: '64kb' }));
  app.use('/api', createApiRoutes(getServices));
  app.use(notFound);
  app.use(errorHandler);

  return app;
}

module.exports = createApp();
module.exports.createApp = createApp;
