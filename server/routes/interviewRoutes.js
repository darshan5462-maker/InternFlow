import { Router } from 'express';
import {
  scheduleInterview,
  listInterviews,
  getInterviewById,
  updateInterview,
  updateStudentNotes
} from '../controllers/interviewController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import {
  scheduleInterviewSchema,
  updateInterviewSchema,
  studentInterviewNotesSchema
} from '../validators/workflowValidators.js';

const router = Router();

router.use(protect);

router.get('/', listInterviews);
router.post('/', authorize('admin'), validate(scheduleInterviewSchema), scheduleInterview);
router.get('/:id', getInterviewById);
router.patch('/:id', authorize('admin'), validate(updateInterviewSchema), updateInterview);
router.patch(
  '/:id/notes',
  authorize('student'),
  validate(studentInterviewNotesSchema),
  updateStudentNotes
);

export default router;
