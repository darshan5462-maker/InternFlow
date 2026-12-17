import { Router } from 'express';
import {
  listInternships,
  getRecommendedInternships,
  getInternshipById,
  createInternship,
  updateInternship,
  archiveOrDeleteInternship
} from '../controllers/internshipController.js';
import { protect, authorize, optionalProtect } from '../middleware/authMiddleware.js';
import { uploadImage } from '../middleware/uploadMiddleware.js';
import { parseJsonFields } from '../middleware/parseJsonFieldsMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import {
  internshipSchema,
  updateInternshipSchema
} from '../validators/internshipValidators.js';

const router = Router();
const internshipJsonFields = ['requiredSkills', 'eligibility', 'stipend', 'contactInfo'];

router.get('/', optionalProtect, listInternships);
router.get('/recommended', protect, authorize('student'), getRecommendedInternships);
router.get('/:id', optionalProtect, getInternshipById);

router.post(
  '/',
  protect,
  authorize('admin'),
  uploadImage.single('companyLogo'),
  parseJsonFields(internshipJsonFields),
  validate(internshipSchema),
  createInternship
);

router.put(
  '/:id',
  protect,
  authorize('admin'),
  uploadImage.single('companyLogo'),
  parseJsonFields(internshipJsonFields),
  validate(updateInternshipSchema),
  updateInternship
);

router.delete('/:id', protect, authorize('admin'), archiveOrDeleteInternship);

export default router;
