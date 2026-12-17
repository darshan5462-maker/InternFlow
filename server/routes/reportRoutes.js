import { Router } from 'express';
import {
  getReportsOverview,
  exportApplicationsCsv
} from '../controllers/reportController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect, authorize('admin'));

router.get('/overview', getReportsOverview);
router.get('/applications/csv', exportApplicationsCsv);

export default router;
