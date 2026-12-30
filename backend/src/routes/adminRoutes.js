const express = require('express');
const adminController = require('../controllers/adminController');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { ROLES } = require('../config/constants');
const { idParamSchema } = require('../validators/commonValidators');
const {
  listUsersQuerySchema,
  updateUserStatusSchema,
  listAuditLogsQuerySchema,
} = require('../validators/adminValidators');
const { createAnnouncementSchema } = require('../validators/featureValidators');

const router = express.Router();

// Every admin route requires valid JWT + admin role
router.use(authenticate, authorize(ROLES.ADMIN));

router.get('/dashboard', adminController.dashboard);
router.get('/analytics', adminController.analytics);
router.get('/reports', adminController.reports);
router.post(
  '/notifications/broadcast',
  validate({ body: createAnnouncementSchema }),
  adminController.broadcast
);
router.get('/users', validate({ query: listUsersQuerySchema }), adminController.listUsers);
router.patch(
  '/users/:id/status',
  validate({ params: idParamSchema, body: updateUserStatusSchema }),
  adminController.updateUserStatus
);
router.get(
  '/audit-logs',
  validate({ query: listAuditLogsQuerySchema }),
  adminController.listAuditLogs
);

module.exports = router;
