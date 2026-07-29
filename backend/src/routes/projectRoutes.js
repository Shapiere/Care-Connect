import { Router } from 'express';
import upload from '../config/multer.js';
import {
  createProject,
  deleteProject,
  getAllProjects,
  getMyProjects,
  getProjectById,
  updateProject,
} from '../controllers/projectController.js';
import { authMiddleware, optionalAuthMiddleware } from '../middleware/authMiddleware.js';
import { writeLimiter } from '../middleware/rateLimit.js';
import validate from '../middleware/validate.js';
import {
  createProjectSchema,
  listProjectsQuerySchema,
  projectIdParams,
  updateProjectSchema,
} from '../validators/projectSchema.js';

const router = Router();

router.get('/', validate({ query: listProjectsQuerySchema }), getAllProjects);

// Harus di atas '/:id' agar tidak tertangkap sebagai id.
router.get('/mine', authMiddleware, getMyProjects);

// optionalAuth: pemilik dan admin boleh melihat project yang belum disetujui.
router.get('/:id', optionalAuthMiddleware, validate({ params: projectIdParams }), getProjectById);

router.post(
  '/',
  authMiddleware,
  writeLimiter,
  upload.single('image'),
  validate({ body: createProjectSchema }),
  createProject,
);

// Otorisasi (pemilik atau admin) diperiksa di controller — pemilik kampanye
// harus bisa memperbaiki pengajuannya sendiri, bukan hanya admin.
router.put(
  '/:id',
  authMiddleware,
  writeLimiter,
  upload.single('image'),
  validate({ params: projectIdParams, body: updateProjectSchema }),
  updateProject,
);

router.delete('/:id', authMiddleware, validate({ params: projectIdParams }), deleteProject);

export default router;
