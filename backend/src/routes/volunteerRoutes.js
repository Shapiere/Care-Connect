import { Router } from 'express';
import {
  getMyVolunteerApplications,
  getPublicProjectVolunteers,
  joinProject,
} from '../controllers/volunteerController.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { writeLimiter } from '../middleware/rateLimit.js';
import validate from '../middleware/validate.js';
import { joinProjectSchema, projectVolunteersQuerySchema } from '../validators/volunteerSchema.js';

const router = Router();

router.post('/', authMiddleware, writeLimiter, validate({ body: joinProjectSchema }), joinProject);

// Daftar relawan publik — nama, status, tanggal. Tanpa nomor HP dan alasan.
router.get('/', validate({ query: projectVolunteersQuerySchema }), getPublicProjectVolunteers);

router.get('/me', authMiddleware, getMyVolunteerApplications);

// CATATAN: PATCH /:id/status dipindahkan sepenuhnya ke
// /api/admin/volunteers/:id/status agar hanya ada satu jalur perubahan status.

export default router;
