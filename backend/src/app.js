const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const swaggerUi = require('swagger-ui-express');
const env = require('./config/env');
const { getDBStatus } = require('./config/db');
const { openApiSpec } = require('./config/openapi');
const { sendSuccess } = require('./utils/apiResponse');
const { mongoSanitize } = require('./middleware/sanitize');
const { apiLimiter } = require('./middleware/rateLimit');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const providerRoutes = require('./routes/providerRoutes');
const policyRoutes = require('./routes/policyRoutes');
const adminRoutes = require('./routes/adminRoutes');
const recommendationRoutes = require('./routes/recommendationRoutes');
const comparisonRoutes = require('./routes/comparisonRoutes');
const savedPolicyRoutes = require('./routes/savedPolicyRoutes');
const documentRoutes = require('./routes/documentRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const enquiryRoutes = require('./routes/enquiryRoutes');
const chatbotRoutes = require('./routes/chatbotRoutes');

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
  app.use(cookieParser());
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(mongoSanitize);

  app.use('/api/v1', apiLimiter);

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

  app.get('/api/v1/docs.json', (_req, res) => res.json(openApiSpec));
  app.use('/api/v1/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));

  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/users', userRoutes);
  app.use('/api/v1/providers', providerRoutes);
  app.use('/api/v1/policies', policyRoutes);
  app.use('/api/v1/admin', adminRoutes);
  app.use('/api/v1/recommendations', recommendationRoutes);
  app.use('/api/v1/comparisons', comparisonRoutes);
  app.use('/api/v1/saved-policies', savedPolicyRoutes);
  app.use('/api/v1/documents', documentRoutes);
  app.use('/api/v1/notifications', notificationRoutes);
  app.use('/api/v1/enquiries', enquiryRoutes);
  app.use('/api/v1/chatbot', chatbotRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
