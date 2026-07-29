import { Router } from 'express';
import { getDonationProof, getProjectImage } from '../controllers/fileController.js';
import { authMiddleware, optionalAuthMiddleware } from '../middleware/authMiddleware.js';

const router = Router();

/**
 * Menggantikan `app.use('/uploads', express.static('uploads'))`.
 * Setiap file kini melewati pemeriksaan kepemilikan sebelum dikirim.
 */
router.get('/projects/:filename', optionalAuthMiddleware, getProjectImage);
router.get('/proofs/:filename', authMiddleware, getDonationProof);

export default router;
