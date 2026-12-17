import { Router } from 'express';
import {
  submitCompletion,
  listCompletions,
  getCompletionById,
  verifyCompletion
} from '../controllers/completionController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { uploadCertificate } from '../middleware/uploadMiddleware.js';
import { parseJsonFields } from '../middleware/parseJsonFieldsMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import {
  submitCompletionSchema,
  verifyCompletionSchema
} from '../validators/workflowValidators.js';

const router = Router();

router.use(protect);

router.get('/', listCompletions);
router.post(
  '/',
  authorize('student'),
  uploadCertificate.single('certificate'),
  parseJsonFields(['skillsLearned']),
  validate(submitCompletionSchema),
  submitCompletion
);
router.get('/:id', getCompletionById);
router.patch(
  '/:id/verify',
  authorize('admin'),
  validate(verifyCompletionSchema),
  verifyCompletion
);

export default router;
