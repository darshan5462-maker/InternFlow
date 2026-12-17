import { Router } from 'express';
import {
  updateAccount,
  uploadAvatar,
  getAllUsers,
  toggleUserStatus
} from '../controllers/userController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { uploadImage } from '../middleware/uploadMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { updateAccountSchema } from '../validators/authValidators.js';

const router = Router();

router.use(protect);

router.patch('/me', validate(updateAccountSchema), updateAccount);
router.post('/me/avatar', uploadImage.single('avatar'), uploadAvatar);

router.get('/', authorize('admin'), getAllUsers);
router.patch('/:id/toggle-status', authorize('admin'), toggleUserStatus);

export default router;
