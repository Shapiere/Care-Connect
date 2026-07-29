import { Router } from 'express';
import {
  getUnreadCount,
  getUserNotifications,
  markAllAsRead,
  markNotificationAsRead,
} from '../controllers/notificationController.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import validate from '../middleware/validate.js';
import { idParams } from '../validators/common.js';

const router = Router();

router.use(authMiddleware);

router.get('/', getUserNotifications);

// Dipakai badge navbar — jauh lebih murah daripada menarik seluruh daftar.
router.get('/unread-count', getUnreadCount);

router.patch('/read-all', markAllAsRead);
router.patch('/:id/read', validate({ params: idParams }), markNotificationAsRead);

export default router;
