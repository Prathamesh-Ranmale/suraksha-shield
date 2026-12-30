const env = require('../config/env');
const { ROLES } = require('../config/constants');
const authService = require('../services/authService');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');

function setRefreshCookie(res, refreshToken, expiresAt) {
  res.cookie(env.refreshCookieName, refreshToken, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: env.isProduction ? 'none' : 'lax',
    expires: expiresAt,
    path: '/api/v1/auth',
  });
}

function clearRefreshCookie(res) {
  res.clearCookie(env.refreshCookieName, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: env.isProduction ? 'none' : 'lax',
    path: '/api/v1/auth',
  });
}

function getRequestMeta(req) {
  return {
    userAgent: req.get('user-agent') || '',
    ipAddress: req.ip || '',
    req,
  };
}

const register = asyncHandler(async (req, res) => {
  const result = await authService.registerCustomer(req.body, getRequestMeta(req));
  setRefreshCookie(res, result.refreshToken, result.refreshExpiresAt);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Registration successful.',
    data: {
      user: result.user,
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
    },
  });
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body, getRequestMeta(req));
  setRefreshCookie(res, result.refreshToken, result.refreshExpiresAt);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Login successful.',
    data: {
      user: result.user,
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
    },
  });
});

const adminLogin = asyncHandler(async (req, res) => {
  const result = await authService.login(
    { ...req.body, requireRole: ROLES.ADMIN },
    getRequestMeta(req)
  );
  setRefreshCookie(res, result.refreshToken, result.refreshExpiresAt);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Admin login successful.',
    data: {
      user: result.user,
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
    },
  });
});

const refresh = asyncHandler(async (req, res) => {
  const rawToken =
    (req.body && req.body.refreshToken) ||
    (req.cookies && req.cookies[env.refreshCookieName]);

  const result = await authService.refreshSession(rawToken, getRequestMeta(req));
  setRefreshCookie(res, result.refreshToken, result.refreshExpiresAt);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Token refreshed successfully.',
    data: {
      user: result.user,
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
    },
  });
});

const logout = asyncHandler(async (req, res) => {
  const rawToken =
    (req.body && req.body.refreshToken) ||
    (req.cookies && req.cookies[env.refreshCookieName]);
  await authService.logout(rawToken, req.user ? req.user._id : null, req);
  clearRefreshCookie(res);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Logged out successfully.',
  });
});

const logoutAll = asyncHandler(async (req, res) => {
  await authService.logoutAll(req.user._id, req);
  clearRefreshCookie(res);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'All active sessions have been revoked.',
  });
});

const me = asyncHandler(async (req, res) => {
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Current user fetched.',
    data: { user: req.user.toJSON() },
  });
});

const sessions = asyncHandler(async (req, res) => {
  const activeSessions = await authService.listActiveSessions(req.user._id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Active sessions fetched.',
    data: { sessions: activeSessions },
  });
});

const forgotPassword = asyncHandler(async (req, res) => {
  const result = await authService.requestPasswordReset(req.body.email, req);
  return sendSuccess(res, {
    statusCode: 200,
    message: result.message,
    data: {
      emailDeliveryConfigured: result.emailDeliveryConfigured,
      ...(result.devResetToken
        ? { devResetToken: result.devResetToken, expiresAt: result.expiresAt }
        : {}),
    },
  });
});

const resetPassword = asyncHandler(async (req, res) => {
  await authService.resetPassword(req.body.token, req.body.newPassword, req);
  clearRefreshCookie(res);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Password reset successful. Please log in with your new password.',
  });
});

module.exports = {
  register,
  login,
  adminLogin,
  refresh,
  logout,
  logoutAll,
  me,
  sessions,
  forgotPassword,
  resetPassword,
};
