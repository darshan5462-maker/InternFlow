import { Router } from 'express';
import {
  createOffer,
  listOffers,
  getOfferById,
  respondToOffer,
  withdrawOffer,
  uploadOfferLetter
} from '../controllers/offerController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { uploadPdf } from '../middleware/uploadMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { createOfferSchema, respondOfferSchema } from '../validators/workflowValidators.js';

const router = Router();

router.use(protect);

router.get('/', listOffers);
router.post(
  '/',
  authorize('admin'),
  uploadPdf.single('offerLetter'),
  validate(createOfferSchema),
  createOffer
);
router.get('/:id', getOfferById);
router.patch(
  '/:id/respond',
  authorize('student'),
  validate(respondOfferSchema),
  respondToOffer
);
router.patch('/:id/withdraw', authorize('admin'), withdrawOffer);
router.post(
  '/:id/offer-letter',
  authorize('admin'),
  uploadPdf.single('offerLetter'),
  uploadOfferLetter
);

export default router;
