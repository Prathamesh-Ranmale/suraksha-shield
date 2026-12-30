const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';
const isTest = nodeEnv === 'test';

const env = {
  nodeEnv,
  isProduction,
  isTest,
  port: parseInt(process.env.PORT, 10) || 5000,
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/policiesDB',
  jwtAccessSecret:
    process.env.JWT_ACCESS_SECRET || (isTest ? 'test-only-access-secret-minimum-32-chars!!' : ''),
  jwtRefreshSecret:
    process.env.JWT_REFRESH_SECRET || (isTest ? 'test-only-refresh-secret-minimum-32-chars!' : ''),
  jwtAccessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  refreshCookieName: process.env.REFRESH_COOKIE_NAME || 'ss_refresh_token',
  storageDriver: process.env.STORAGE_DRIVER || 'local',
  uploadDir: path.resolve(__dirname, '../../', process.env.UPLOAD_DIR || './uploads'),
  logLevel: process.env.LOG_LEVEL || 'info',
  bootstrapAdminEmail: process.env.BOOTSTRAP_ADMIN_EMAIL || '',
  bootstrapAdminPassword: process.env.BOOTSTRAP_ADMIN_PASSWORD || '',
};

function validateJwtConfig() {
  if (!env.jwtAccessSecret || env.jwtAccessSecret.length < 32) {
    throw new Error('JWT_ACCESS_SECRET must be set and at least 32 characters long.');
  }
  if (!env.jwtRefreshSecret || env.jwtRefreshSecret.length < 32) {
    throw new Error('JWT_REFRESH_SECRET must be set and at least 32 characters long.');
  }
  if (env.jwtAccessSecret === env.jwtRefreshSecret) {
    throw new Error('JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be different.');
  }
}

module.exports = { ...env, validateJwtConfig };
