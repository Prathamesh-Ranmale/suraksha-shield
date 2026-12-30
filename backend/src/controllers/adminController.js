const adminService = require('../services/adminService');
const analyticsService = require('../services/analyticsService');
const notificationService = require('../services/notificationService');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');

const dashboard = asyncHandler(async (_req, res) => {
  const data = await adminService.getDashboardSummary();
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Admin dashboard summary fetched.',
    data,
  });
});

const listUsers = asyncHandler(async (req, res) => {
  const data = await adminService.listUsers(req.validatedQuery || req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Users fetched.',
    data: { users: data.users },
    meta: data.pagination,
  });
});

const updateUserStatus = asyncHandler(async (req, res) => {
  const user = await adminService.updateUserStatus(
    req.params.id,
    req.body.isActive,
    req.user,
    req
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: `User account ${user.isActive ? 'activated' : 'suspended'}.`,
    data: { user },
  });
});

const listAuditLogs = asyncHandler(async (req, res) => {
  const data = await adminService.listAuditLogs(req.validatedQuery || req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Audit logs fetched.',
    data: { logs: data.logs },
    meta: data.pagination,
  });
});

const analytics = asyncHandler(async (_req, res) => {
  const data = await analyticsService.getAdminAnalytics();
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Admin analytics fetched.',
    data,
  });
});

const reports = asyncHandler(async (req, res) => {
  const type = String(req.query.type || 'catalogue');
  const format = String(req.query.format || 'csv');
  const report = await analyticsService.exportAdminReport(type, format);
  res.setHeader('Content-Type', report.contentType);
  res.setHeader('Content-Disposition', `attachment; filename="${report.fileName}"`);
  return res.send(report.body);
});

const broadcast = asyncHandler(async (req, res) => {
  const result = await notificationService.broadcastAnnouncement(req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: `Announcement sent to ${result.recipientsCount} active customer(s).`,
    data: result,
  });
});

module.exports = {
  dashboard,
  listUsers,
  updateUserStatus,
  listAuditLogs,
  analytics,
  reports,
  broadcast,
};
