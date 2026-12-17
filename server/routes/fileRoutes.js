import { Router } from 'express';
import { servePrivateFile, servePublicFile } from '../controllers/fileController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/public/:folder/:filename', servePublicFile);
router.get('/private/:folder/:filename', protect, servePrivateFile);

export default router;
