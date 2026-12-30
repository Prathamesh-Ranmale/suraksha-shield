const express = require('express');
const notificationService = require('../services/notificationService');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { idParamSchema } = require('../validators/commonValidators');
const { historyQuerySchema } = require('../validators/featureValidators');

const router = express.Router();
router.use(authenticate);

router.get(
  '/',
  validate({ query: historyQuerySchema }),
  asyncHandler(async (req, res) => {
    const data = await notificationService.listUserNotifications(
      req.user._id,
      req.validatedQuery || req.query
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Notifications fetched.',
      data: { notifications: data.notifications, unreadCount: data.unreadCount },
      meta: data.pagination,
    });
  })
);

router.patch(
  '/read-all',
  asyncHandler(async (req, res) => {
    await notificationService.markAllAsRead(req.user._id);
    return sendSuccess(res, { statusCode: 200, message: 'All notifications marked as read.' });
  })
);

router.patch(
  '/:id/read',
  validate({ params: idParamSchema }),
  asyncHandler(async (req, res) => {
    const notification = await notificationService.markAsRead(req.params.id, req.user._id);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Notification marked as read.',
      data: { notification },
    });
  })
);

module.exports = router;
