import { Router } from 'express';
import {
  listProgress,
  getProgressById,
  updateProgress,
  toggleMilestone
} from '../controllers/progressController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { updateProgressSchema } from '../validators/workflowValidators.js';

const router = Router();

router.use(protect);

router.get('/', listProgress);
router.get('/:id', getProgressById);
router.patch('/:id', validate(updateProgressSchema), updateProgress);
router.patch('/:id/milestones/:milestoneId', toggleMilestone);

export default router;
