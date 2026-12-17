import { Router } from 'express';
import {
  applyToInternship,
  listApplications,
  getApplicationById,
  updateApplicationStatus,
  withdrawApplication
} from '../controllers/applicationController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import {
  createApplicationSchema,
  updateApplicationStatusSchema
} from '../validators/workflowValidators.js';

const router = Router();

router.use(protect);

router.get('/', listApplications);
router.post('/', authorize('student'), validate(createApplicationSchema), applyToInternship);
router.get('/:id', getApplicationById);
router.patch(
  '/:id/status',
  authorize('admin'),
  validate(updateApplicationStatusSchema),
  updateApplicationStatus
);
router.patch('/:id/withdraw', authorize('student'), withdrawApplication);

export default router;
