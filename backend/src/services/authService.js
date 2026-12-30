const bcrypt = require('bcryptjs');
const env = require('../config/env');
const { ROLES } = require('../config/constants');
const { User } = require('../models');
const AppError = require('../utils/AppError');
const { recordAuditLog } = require('../utils/audit');
const {
  hashToken,
  generateOpaqueToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} = require('../utils/tokens');

const BCRYPT_ROUNDS = 12;
const MAX_ACTIVE_SESSIONS = 10;

async function issueSession(user, meta = {}) {
  const accessToken = signAccessToken(user);
  const { token: refreshToken, expiresAt } = signRefreshToken(user);
  const tokenHash = hashToken(refreshToken);

  // Prune expired / revoked excess tokens and cap session list
  const now = new Date();
  const activeTokens = (user.refreshTokens || []).filter(
    (entry) => !entry.revokedAt && entry.expiresAt > now
  );
  activeTokens.push({
    tokenHash,
    userAgent: String(meta.userAgent || '').slice(0, 300),
    ipAddress: String(meta.ipAddress || ''),
    createdAt: now,
    expiresAt,
    revokedAt: null,
  });

  user.refreshTokens = activeTokens.slice(-MAX_ACTIVE_SESSIONS);
  user.lastLoginAt = now;
  await user.save();

  return { accessToken, refreshToken, refreshExpiresAt: expiresAt };
}

async function registerCustomer(payload, meta = {}) {
  const email = payload.email.toLowerCase().trim();
  const existing = await User.findOne({ email }).lean();
  if (existing) {
    throw new AppError('An account with this email already exists.', 409, 'EMAIL_ALREADY_EXISTS');
  }

  const hashedPassword = await bcrypt.hash(payload.password, BCRYPT_ROUNDS);
  const user = await User.create({
    firstName: payload.firstName,
    lastName: payload.lastName,
    email,
    password: hashedPassword,
    phone: payload.phone || '',
    role: ROLES.CUSTOMER, // Never allow self-registration as admin
    isActive: true,
    consent: {
      privacyAccepted: true,
      privacyAcceptedAt: new Date(),
    },
  });

  const session = await issueSession(user, meta);
  await recordAuditLog({
    actor: user,
    action: 'USER_REGISTERED',
    entityType: 'User',
    entityId: user._id,
    req: meta.req,
  });

  return {
    user: user.toJSON(),
    ...session,
  };
}

async function login({ email, password, requireRole = null }, meta = {}) {
  const normalizedEmail = String(email).toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail }).select(
    '+password +refreshTokens'
  );

  // Constant-time-safe failure message
  if (!user) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  if (!user.isActive) {
    throw new AppError(
      'Your account has been deactivated. Please contact support.',
      403,
      'ACCOUNT_DEACTIVATED'
    );
  }

  if (requireRole && user.role !== requireRole) {
    throw new AppError(
      'Access denied for this login portal.',
      403,
      'ROLE_MISMATCH'
    );
  }

  const session = await issueSession(user, meta);
  await recordAuditLog({
    actor: user,
    action: user.role === ROLES.ADMIN ? 'ADMIN_LOGIN' : 'USER_LOGIN',
    entityType: 'User',
    entityId: user._id,
    req: meta.req,
  });

  return {
    user: user.toJSON(),
    ...session,
  };
}

async function refreshSession(rawRefreshToken, meta = {}) {
  if (!rawRefreshToken) {
    throw new AppError('Refresh token is required.', 401, 'REFRESH_TOKEN_MISSING');
  }

  const decoded = verifyRefreshToken(rawRefreshToken);
  const incomingHash = hashToken(rawRefreshToken);

  const user = await User.findById(decoded.sub).select('+refreshTokens');
  if (!user || !user.isActive) {
    throw new AppError('Account not found or deactivated.', 401, 'INVALID_REFRESH_TOKEN');
  }

  const now = new Date();
  const tokenEntry = (user.refreshTokens || []).find((t) => t.tokenHash === incomingHash);

  // Token reuse or unknown token -> revoke all active sessions for safety
  if (!tokenEntry || tokenEntry.revokedAt || tokenEntry.expiresAt <= now) {
    user.refreshTokens = [];
    await user.save();
    await recordAuditLog({
      actor: user,
      action: 'SECURITY_REFRESH_TOKEN_REUSE',
      entityType: 'User',
      entityId: user._id,
      req: meta.req,
    });
    throw new AppError(
      'Refresh token is no longer valid. All sessions have been revoked for security.',
      401,
      'REFRESH_TOKEN_REUSED'
    );
  }

  // Rotate: remove old token entry and issue a fresh pair
  user.refreshTokens = user.refreshTokens.filter((t) => t.tokenHash !== incomingHash);
  const session = await issueSession(user, meta);

  return {
    user: user.toJSON(),
    ...session,
  };
}

async function logout(rawRefreshToken, userId = null, req = null) {
  if (!rawRefreshToken) return;
  const incomingHash = hashToken(rawRefreshToken);

  const query = userId ? { _id: userId } : { 'refreshTokens.tokenHash': incomingHash };
  const user = await User.findOne(query).select('+refreshTokens');
  if (!user) return;

  user.refreshTokens = (user.refreshTokens || []).filter((t) => t.tokenHash !== incomingHash);
  await user.save();

  await recordAuditLog({
    actor: user,
    action: 'USER_LOGOUT',
    entityType: 'User',
    entityId: user._id,
    req,
  });
}

async function logoutAll(userId, req = null) {
  const user = await User.findById(userId).select('+refreshTokens');
  if (!user) return;
  user.refreshTokens = [];
  await user.save();
  await recordAuditLog({
    actor: user,
    action: 'USER_LOGOUT_ALL_SESSIONS',
    entityType: 'User',
    entityId: user._id,
    req,
  });
}

async function listActiveSessions(userId) {
  const user = await User.findById(userId).select('+refreshTokens');
  if (!user) {
    throw new AppError('User not found.', 404, 'USER_NOT_FOUND');
  }
  const now = new Date();
  return (user.refreshTokens || [])
    .filter((t) => !t.revokedAt && t.expiresAt > now)
    .map((t, index) => ({
      sessionIndex: index,
      userAgent: t.userAgent,
      ipAddress: t.ipAddress,
      createdAt: t.createdAt,
      expiresAt: t.expiresAt,
    }));
}

async function requestPasswordReset(email, req = null) {
  const normalizedEmail = String(email).toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail }).select(
    '+passwordResetTokenHash +passwordResetExpiresAt'
  );

  // Neutral response avoids account enumeration
  const baseResponse = {
    message:
      'If an account exists for that email, password reset instructions have been prepared.',
    emailDeliveryConfigured: false,
  };

  if (!user || !user.isActive) {
    return baseResponse;
  }

  const rawToken = generateOpaqueToken(32);
  user.passwordResetTokenHash = hashToken(rawToken);
  user.passwordResetExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
  await user.save();

  await recordAuditLog({
    actor: user,
    action: 'PASSWORD_RESET_REQUESTED',
    entityType: 'User',
    entityId: user._id,
    req,
  });

  if (!env.isProduction) {
    baseResponse.devResetToken = rawToken;
    baseResponse.expiresAt = user.passwordResetExpiresAt;
  }

  return baseResponse;
}

async function resetPassword(rawToken, newPassword, req = null) {
  const tokenHash = hashToken(rawToken);
  const user = await User.findOne({
    passwordResetTokenHash: tokenHash,
    passwordResetExpiresAt: { $gt: new Date() },
  }).select('+password +refreshTokens +passwordResetTokenHash +passwordResetExpiresAt');

  if (!user) {
    throw new AppError('Reset token is invalid or has expired.', 400, 'INVALID_RESET_TOKEN');
  }

  user.password = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  user.passwordResetTokenHash = null;
  user.passwordResetExpiresAt = null;
  // Invalidate all existing sessions after password reset
  user.refreshTokens = [];
  await user.save();

  await recordAuditLog({
    actor: user,
    action: 'PASSWORD_RESET_COMPLETED',
    entityType: 'User',
    entityId: user._id,
    req,
  });
}

module.exports = {
  registerCustomer,
  login,
  refreshSession,
  logout,
  logoutAll,
  listActiveSessions,
  requestPasswordReset,
  resetPassword,
};
