const bcrypt = require('bcryptjs');
const { User, Recommendation, Comparison, SavedPolicy } = require('../models');
const AppError = require('../utils/AppError');
const { recordAuditLog } = require('../utils/audit');

const BCRYPT_ROUNDS = 12;

async function getProfile(userId) {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('User not found.', 404, 'USER_NOT_FOUND');
  }
  return user.toJSON();
}

async function updateProfile(userId, updates, req = null) {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('User not found.', 404, 'USER_NOT_FOUND');
  }

  if (updates.firstName !== undefined) user.firstName = updates.firstName;
  if (updates.lastName !== undefined) user.lastName = updates.lastName;
  if (updates.phone !== undefined) user.phone = updates.phone;
  if (updates.dateOfBirth !== undefined) user.dateOfBirth = updates.dateOfBirth;

  if (updates.notificationPreferences) {
    user.notificationPreferences = {
      ...user.notificationPreferences.toObject?.(),
      ...user.notificationPreferences,
      ...updates.notificationPreferences,
    };
  }

  if (updates.consent) {
    if (updates.consent.sensitiveDataConsent !== undefined) {
      user.consent.sensitiveDataConsent = updates.consent.sensitiveDataConsent;
      user.consent.sensitiveDataConsentAt = updates.consent.sensitiveDataConsent
        ? new Date()
        : null;
    }
    if (updates.consent.marketingConsent !== undefined) {
      user.consent.marketingConsent = updates.consent.marketingConsent;
    }
  }

  await user.save();

  await recordAuditLog({
    actor: user,
    action: 'USER_PROFILE_UPDATED',
    entityType: 'User',
    entityId: user._id,
    changes: Object.keys(updates),
    req,
  });

  return user.toJSON();
}

async function changePassword(userId, currentPassword, newPassword, req = null) {
  const user = await User.findById(userId).select('+password +refreshTokens');
  if (!user) {
    throw new AppError('User not found.', 404, 'USER_NOT_FOUND');
  }

  const isMatch = await bcrypt.compare(currentPassword, user.password);
  if (!isMatch) {
    throw new AppError('Current password is incorrect.', 400, 'INVALID_CURRENT_PASSWORD');
  }

  const isSame = await bcrypt.compare(newPassword, user.password);
  if (isSame) {
    throw new AppError('New password must differ from current password.', 400, 'PASSWORD_UNCHANGED');
  }

  user.password = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  // Revoke other active refresh sessions on password change
  user.refreshTokens = [];
  await user.save();

  await recordAuditLog({
    actor: user,
    action: 'USER_PASSWORD_CHANGED',
    entityType: 'User',
    entityId: user._id,
    req,
  });
}

async function getUserHistory(userId) {
  const [recommendations, comparisons, savedPolicies] = await Promise.all([
    Recommendation.find({ userId })
      .sort({ createdAt: -1 })
      .limit(20)
      .select('category mode recommendedResults rejectedPolicies algorithmMeta createdAt')
      .lean(),
    Comparison.find({ userId })
      .sort({ createdAt: -1 })
      .limit(20)
      .select('title policyIds policySnapshots createdAt')
      .lean(),
    SavedPolicy.find({ userId })
      .sort({ createdAt: -1 })
      .limit(20)
      .populate('policyId', 'name provider type premium coverage riskLevel status')
      .lean(),
  ]);

  return {
    recommendations,
    comparisons,
    savedPolicies,
  };
}

module.exports = {
  getProfile,
  updateProfile,
  changePassword,
  getUserHistory,
};
