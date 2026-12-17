import { Router } from 'express';
import {
  getMyProfile,
  updateMyProfile,
  uploadResume,
  listStudents,
  getStudentById
} from '../controllers/studentController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { uploadPdf } from '../middleware/uploadMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { updateStudentProfileSchema } from '../validators/studentValidators.js';

const router = Router();

router.use(protect);

router.get('/me/profile', authorize('student'), getMyProfile);
router.put(
  '/me/profile',
  authorize('student'),
  validate(updateStudentProfileSchema),
  updateMyProfile
);
router.post(
  '/me/resume',
  authorize('student'),
  uploadPdf.single('resume'),
  uploadResume
);

router.get('/', authorize('admin'), listStudents);
router.get('/:id', authorize('admin'), getStudentById);

export default router;
