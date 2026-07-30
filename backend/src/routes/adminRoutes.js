import { Router } from 'express';
import {
  deleteProject,
  getAllDonations,
  getAllProjects,
  getAllVolunteers,
  getStats,
  updateDonationStatus,
  updateProjectStatus,
  updateVolunteerStatus,
} from '../controllers/adminController.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import roleMiddleware from '../middleware/roleMiddleware.js';
import validate from '../middleware/validate.js';
import {
  adminDonationsQuerySchema,
  adminProjectsQuerySchema,
  adminVolunteersQuerySchema,
} from '../validators/adminSchema.js';
import { idParams } from '../validators/common.js';
import { donationStatusSchema } from '../validators/donationSchema.js';
import { projectStatusSchema } from '../validators/projectSchema.js';
import { volunteerStatusSchema } from '../validators/volunteerSchema.js';

const router = Router();

// Semua route di bawah ini butuh login DAN role admin.
router.use(authMiddleware, roleMiddleware('admin'));

router.get('/stats', getStats);

router.get('/projects', validate({ query: adminProjectsQuerySchema }), getAllProjects);
router.put('/projects/:id/status', validate({ params: idParams, body: projectStatusSchema }), updateProjectStatus);
router.delete('/projects/:id', validate({ params: idParams }), deleteProject);

router.get('/donations', validate({ query: adminDonationsQuerySchema }), getAllDonations);
router.patch('/donations/:id/status', validate({ params: idParams, body: donationStatusSchema }), updateDonationStatus);

router.get('/volunteers', validate({ query: adminVolunteersQuerySchema }), getAllVolunteers);
router.patch(
  '/volunteers/:id/status',
  validate({ params: idParams, body: volunteerStatusSchema }),
  updateVolunteerStatus,
);

export default router;
