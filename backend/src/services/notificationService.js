const { Notification, User } = require('../models');
const { sendEmail } = require('../utils/mailer');
const AppError = require('../utils/AppError');

async function notifyUser({ userId, type, title, message, relatedEntityType = null, relatedEntityId = null }) {
  const user = await User.findById(userId).select('email notificationPreferences isActive').lean();
  if (!user || !user.isActive) return null;

  const prefs = user.notificationPreferences || { inApp: true, email: true };
  const channels = [];
  if (prefs.inApp !== false) channels.push('in_app');

  let emailSentAt = null;
  if (prefs.email) {
    const emailRes = await sendEmail({ to: user.email, subject: title, text: message });
    if (emailRes.sent) {
      channels.push('email');
      emailSentAt = new Date();
    }
  }

  return Notification.create({
    userId,
    type,
    title,
    message,
    relatedEntityType,
    relatedEntityId,
    channels: channels.length ? channels : ['in_app'],
    emailSentAt,
  });
}

async function listUserNotifications(userId, query = {}) {
  const page = query.page || 1;
  const limit = query.limit || 20;
  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find({ userId })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Notification.countDocuments({ userId }),
    Notification.countDocuments({ userId, isRead: false }),
  ]);

  return {
    notifications,
    unreadCount,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

async function markAsRead(id, userId) {
  const notif = await Notification.findOneAndUpdate(
    { _id: id, userId },
    { isRead: true, readAt: new Date() },
    { new: true }
  );
  if (!notif) throw new AppError('Notification not found.', 404, 'NOTIFICATION_NOT_FOUND');
  return notif;
}

async function markAllAsRead(userId) {
  await Notification.updateMany({ userId, isRead: false }, { isRead: true, readAt: new Date() });
}

async function broadcastAnnouncement({ title, message }) {
  const users = await User.find({ isActive: true, role: 'customer' }).select('_id').lean();
  const docs = users.map((u) => ({
    userId: u._id,
    type: 'announcement',
    title,
    message,
    channels: ['in_app'],
  }));
  if (docs.length > 0) await Notification.insertMany(docs);
  return { recipientsCount: docs.length };
}

module.exports = {
  notifyUser,
  listUserNotifications,
  markAsRead,
  markAllAsRead,
  broadcastAnnouncement,
};
