import { Router } from 'express';
import {
  listNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  sendAdminNotification,
  listSentNotifications
} from '../controllers/notificationController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { sendNotificationSchema } from '../validators/workflowValidators.js';

const router = Router();

router.use(protect);

router.get('/', listNotifications);
router.patch('/read-all', markAllAsRead);
router.patch('/:id/read', markAsRead);
router.delete('/:id', deleteNotification);

router.get('/sent', authorize('admin'), listSentNotifications);
router.post(
  '/send',
  authorize('admin'),
  validate(sendNotificationSchema),
  sendAdminNotification
);

export default router;
