const {
  User,
  Provider,
  Policy,
  Recommendation,
  SavedPolicy,
  AuditLog,
  Enquiry,
} = require('../models');
const { ROLES } = require('../config/constants');
const AppError = require('../utils/AppError');
const { escapeRegex } = require('../utils/regexEscape');
const { recordAuditLog } = require('../utils/audit');

async function getDashboardSummary() {
  const [
    totalCustomers,
    activePolicies,
    inactivePolicies,
    archivedPolicies,
    totalProviders,
    totalRecommendations,
    totalSavedPolicies,
    totalEnquiries,
    categoryBreakdown,
  ] = await Promise.all([
    User.countDocuments({ role: ROLES.CUSTOMER }),
    Policy.countDocuments({ status: 'active' }),
    Policy.countDocuments({ status: 'inactive' }),
    Policy.countDocuments({ status: 'archived' }),
    Provider.countDocuments({ isActive: true }),
    Recommendation.countDocuments({}),
    SavedPolicy.countDocuments({}),
    Enquiry.countDocuments({}),
    Policy.aggregate([
      { $match: { status: 'active' } },
      { $group: { _id: '$type', count: { $sum: 1 }, avgPremium: { $avg: '$premium' } } },
      { $sort: { count: -1 } },
    ]),
  ]);

  return {
    metrics: {
      totalCustomers,
      activePolicies,
      inactivePolicies,
      archivedPolicies,
      totalProviders,
      totalRecommendations,
      totalSavedPolicies,
      totalEnquiries,
    },
    categoryBreakdown: categoryBreakdown.map((c) => ({
      category: c._id,
      count: c.count,
      avgPremium: Math.round(c.avgPremium || 0),
    })),
    note: 'Recommendation counts represent advisory searches, not actual policy purchases.',
  };
}

async function listUsers(query = {}) {
  const page = query.page || 1;
  const limit = query.limit || 20;
  const filter = {};

  if (query.role && query.role !== 'all') filter.role = query.role;
  if (query.isActive === 'true') filter.isActive = true;
  if (query.isActive === 'false') filter.isActive = false;
  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [{ firstName: regex }, { lastName: regex }, { email: regex }];
  }

  const [users, total] = await Promise.all([
    User.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    User.countDocuments(filter),
  ]);

  return {
    users,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

async function updateUserStatus(targetUserId, isActive, actor, req = null) {
  if (String(targetUserId) === String(actor._id) && !isActive) {
    throw new AppError('You cannot deactivate your own admin account.', 400, 'SELF_DEACTIVATION_BLOCKED');
  }

  const user = await User.findById(targetUserId).select('+refreshTokens');
  if (!user) {
    throw new AppError('User not found.', 404, 'USER_NOT_FOUND');
  }

  user.isActive = isActive;
  if (!isActive) {
    // Immediately invalidate active refresh sessions when suspending a user
    user.refreshTokens = [];
  }
  await user.save();

  await recordAuditLog({
    actor,
    action: isActive ? 'USER_ACTIVATED' : 'USER_SUSPENDED',
    entityType: 'User',
    entityId: user._id,
    changes: { isActive },
    req,
  });

  return user.toJSON();
}

async function listAuditLogs(query = {}) {
  const page = query.page || 1;
  const limit = query.limit || 25;
  const filter = {};

  if (query.action) filter.action = new RegExp(escapeRegex(query.action), 'i');
  if (query.entityType) filter.entityType = new RegExp(escapeRegex(query.entityType), 'i');
  if (query.actorEmail) filter.actorEmail = new RegExp(escapeRegex(query.actorEmail), 'i');

  const [logs, total] = await Promise.all([
    AuditLog.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    AuditLog.countDocuments(filter),
  ]);

  return {
    logs,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

module.exports = {
  getDashboardSummary,
  listUsers,
  updateUserStatus,
  listAuditLogs,
};
