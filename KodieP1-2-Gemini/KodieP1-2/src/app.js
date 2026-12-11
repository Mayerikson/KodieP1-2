const express = require('express');
const helmet = require('helmet');
const { randomUUID } = require('node:crypto');
const healthRoutes = require('./routes/health.routes');
const classificationRoutes = require('./routes/classification.routes');
const { notFound, errorHandler } = require('./middlewares/error-handler');

function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet());
  app.use((req, res, next) => {
    req.id = randomUUID();
    res.setHeader('X-Request-Id', req.id);
    next();
  });
  app.use(express.json({ limit: '32kb' }));
  app.use('/health', healthRoutes);
  app.use('/api/v1/messages', classificationRoutes);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
