import { Router } from 'express';
import {
  getStudentDashboard,
  getAdminDashboard
} from '../controllers/analyticsController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect);

router.get('/student', authorize('student'), getStudentDashboard);
router.get('/admin', authorize('admin'), getAdminDashboard);

export default router;
