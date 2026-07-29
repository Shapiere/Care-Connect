import { Router } from 'express';
import upload from '../config/multer.js';
import { createNewDonation, getMyDonations, getPublicProjectDonations } from '../controllers/donationController.js';
import { authMiddleware, optionalAuthMiddleware } from '../middleware/authMiddleware.js';
import { writeLimiter } from '../middleware/rateLimit.js';
import validate from '../middleware/validate.js';
import { createDonationSchema, projectDonationsQuerySchema } from '../validators/donationSchema.js';

const router = Router();

// Menerima donatur login maupun tamu.
router.post(
  '/',
  optionalAuthMiddleware,
  writeLimiter,
  upload.single('proof_image'),
  validate({ body: createDonationSchema }),
  createNewDonation,
);

router.get('/', authMiddleware, getMyDonations);

// Daftar donatur publik — hanya donasi terverifikasi, tanpa data kontak.
router.get('/project', validate({ query: projectDonationsQuerySchema }), getPublicProjectDonations);

// CATATAN: PATCH /:id/status sengaja dihapus dari sini.
// Verifikasi donasi kini hanya ada di PATCH /api/admin/donations/:id/status yang
// dilindungi roleMiddleware('admin'). Endpoint lama hanya meminta login biasa,
// sehingga user mana pun bisa menandai donasi siapa pun sebagai berhasil.

export default router;
