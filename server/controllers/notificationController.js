import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { createBulkNotifications } from '../services/notificationService.js';
import { logActivity } from '../services/activityLogService.js';

export const listNotifications = asyncHandler(async (req, res) => {
  const { isRead, type, page = 1, limit = 25 } = req.query;
  const filter = { recipient: req.user._id };

  if (isRead !== undefined && isRead !== '') {
    filter.isRead = isRead === 'true';
  }
  if (type) filter.type = type;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 25));
  const skip = (pageNum - 1) * limitNum;

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
    Notification.countDocuments(filter),
    Notification.countDocuments({ recipient: req.user._id, isRead: false })
  ]);

  return sendSuccess(
    res,
    200,
    'Notifications fetched',
    { notifications, unreadCount },
    {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum)
    }
  );
});

export const markAsRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOne({
    _id: req.params.id,
    recipient: req.user._id
  });
  if (!notification) {
    throw new ApiError(404, 'Notification not found');
  }

  notification.isRead = true;
  notification.readAt = new Date();
  await notification.save();

  return sendSuccess(res, 200, 'Notification marked as read', notification);
});

export const markAllAsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    { recipient: req.user._id, isRead: false },
    { $set: { isRead: true, readAt: new Date() } }
  );
  return sendSuccess(res, 200, 'All notifications marked as read');
});

export const deleteNotification = asyncHandler(async (req, res) => {
  const deleted = await Notification.findOneAndDelete({
    _id: req.params.id,
    recipient: req.user._id
  });
  if (!deleted) {
    throw new ApiError(404, 'Notification not found');
  }
  return sendSuccess(res, 200, 'Notification deleted');
});

export const sendAdminNotification = asyncHandler(async (req, res) => {
  const { recipientIds, sendToAllStudents, title, message, type } = req.body;

  let targets = [];
  if (sendToAllStudents) {
    const students = await User.find({ role: 'student', isActive: true }).select('_id');
    targets = students.map((s) => s._id);
  } else if (Array.isArray(recipientIds) && recipientIds.length > 0) {
    const validUsers = await User.find({ _id: { $in: recipientIds } }).select('_id');
    targets = validUsers.map((u) => u._id);
  }

  if (targets.length === 0) {
    throw new ApiError(400, 'Please select at least one recipient student');
  }

  const created = await createBulkNotifications({
    recipients: targets,
    title,
    message,
    type: type || 'announcement',
    sentBy: req.user._id
  });

  await logActivity({
    actor: req.user._id,
    action: 'NOTIFICATION_SENT',
    entityType: 'Notification',
    summary: `Admin sent "${title}" to ${targets.length} student(s)`,
    ipAddress: req.ip
  });

  return sendSuccess(res, 201, `Notification sent to ${created.length} recipient(s)`, {
    sentCount: created.length
  });
});

export const listSentNotifications = asyncHandler(async (req, res) => {
  const sent = await Notification.find({ sentBy: req.user._id })
    .populate('recipient', 'name email')
    .sort({ createdAt: -1 })
    .limit(50);

  return sendSuccess(res, 200, 'Sent notifications fetched', sent);
});
