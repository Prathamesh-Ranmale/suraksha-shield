const adminService = require('../services/adminService');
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

module.exports = {
  dashboard,
  listUsers,
  updateUserStatus,
  listAuditLogs,
};
