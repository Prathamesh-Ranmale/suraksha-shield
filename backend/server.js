const env = require('./src/config/env');
const { connectDB, disconnectDB } = require('./src/config/db');
const { createApp } = require('./src/app');
const logger = require('./src/utils/logger');

let server;

async function start() {
  env.validateJwtConfig();
  await connectDB(env.mongoUri);
  const app = createApp();

  server = app.listen(env.port, () => {
    logger.info('Suraksha Shield backend started', {
      port: env.port,
      environment: env.nodeEnv,
      apiBase: '/api/v1',
      docs: '/api/v1/docs',
    });
  });
}

async function shutdown(signal) {
  logger.info(`Received ${signal}. Starting graceful shutdown...`);
  if (server) {
    await new Promise((resolve) => server.close(resolve));
    logger.info('HTTP server closed');
  }
  await disconnectDB();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled Promise Rejection', {
    message: reason instanceof Error ? reason.message : String(reason),
  });
});

start().catch((err) => {
  logger.error('Failed to start server', { message: err.message });
  process.exit(1);
});
