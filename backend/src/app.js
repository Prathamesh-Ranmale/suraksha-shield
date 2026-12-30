const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const env = require('./config/env');
const { getDBStatus } = require('./config/db');
const { sendSuccess } = require('./utils/apiResponse');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(
    cors({
      origin: env.clientOrigin.split(',').map((s) => s.trim()),
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  app.get('/api/v1/health', (_req, res) => {
    const db = getDBStatus();
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Service is healthy',
      data: {
        status: 'ok',
        environment: env.nodeEnv,
        uptimeSeconds: Math.round(process.uptime()),
        timestamp: new Date().toISOString(),
        database: db,
      },
    });
  });

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
