const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const AppError = require('./AppError');

function parseDurationToMs(duration) {
  if (typeof duration === 'number') return duration * 1000;
  const match = /^(\d+)([smhd])$/.exec(String(duration).trim());
  if (!match) return 7 * 24 * 60 * 60 * 1000;
  const value = parseInt(match[1], 10);
  const unit = match[2];
  const multipliers = { s: 1000, m: 60000, h: 3600000, d: 86400000 };
  return value * multipliers[unit];
}

function hashToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
}

function generateOpaqueToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('hex');
}

function signAccessToken(user) {
  return jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
      email: user.email,
      type: 'access',
    },
    env.jwtAccessSecret,
    { expiresIn: env.jwtAccessExpiresIn }
  );
}

function signRefreshToken(user, jti = crypto.randomUUID()) {
  const token = jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
      jti,
      type: 'refresh',
    },
    env.jwtRefreshSecret,
    { expiresIn: env.jwtRefreshExpiresIn }
  );
  const expiresAt = new Date(Date.now() + parseDurationToMs(env.jwtRefreshExpiresIn));
  return { token, jti, expiresAt };
}

function verifyAccessToken(token) {
  try {
    const decoded = jwt.verify(token, env.jwtAccessSecret);
    if (decoded.type !== 'access') {
      throw new AppError('Invalid token type.', 401, 'INVALID_TOKEN');
    }
    return decoded;
  } catch (err) {
    if (err instanceof AppError) throw err;
    if (err.name === 'TokenExpiredError') {
      throw new AppError('Access token has expired.', 401, 'TOKEN_EXPIRED');
    }
    throw new AppError('Invalid access token.', 401, 'INVALID_TOKEN');
  }
}

function verifyRefreshToken(token) {
  try {
    const decoded = jwt.verify(token, env.jwtRefreshSecret);
    if (decoded.type !== 'refresh') {
      throw new AppError('Invalid refresh token type.', 401, 'INVALID_REFRESH_TOKEN');
    }
    return decoded;
  } catch (err) {
    if (err instanceof AppError) throw err;
    if (err.name === 'TokenExpiredError') {
      throw new AppError('Refresh token has expired. Please log in again.', 401, 'REFRESH_TOKEN_EXPIRED');
    }
    throw new AppError('Invalid refresh token.', 401, 'INVALID_REFRESH_TOKEN');
  }
}

module.exports = {
  parseDurationToMs,
  hashToken,
  generateOpaqueToken,
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
};
