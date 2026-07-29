import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import env from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { globalLimiter } from './middleware/rateLimit.js';
import adminRoutes from './routes/adminRoutes.js';
import authRoutes from './routes/authRoutes.js';
import donationRoutes from './routes/donationRoutes.js';
import fileRoutes from './routes/fileRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import projectRoutes from './routes/projectRoutes.js';
import statsRoutes from './routes/statsRoutes.js';
import volunteerRoutes from './routes/volunteerRoutes.js';

export const createApp = () => {
  const app = express();

  // Di belakang reverse proxy (Railway/Render), IP asli ada di X-Forwarded-For.
  // Tanpa ini rate limiter melihat semua request datang dari satu IP proxy.
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(
    helmet({
      // Gambar dilayani ke frontend yang beda origin, jadi CORP default
      // 'same-origin' harus dilonggarkan — kalau tidak, <img> akan diblokir.
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  // Allowlist origin, bukan wildcard. Sebelumnya `cors()` polos mengizinkan
  // semua origin memanggil API ini dari browser mana pun.
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || env.corsOrigins.includes(origin)) return callback(null, true);
        return callback(null, false);
      },
      credentials: true,
    }),
  );

  app.use(express.json({ limit: '100kb' }));
  app.use(express.urlencoded({ extended: true, limit: '100kb' }));
  app.use(globalLimiter);

  app.get('/api/health', (req, res) => res.json({ status: 'success', message: 'CareConnect API is running' }));

  app.use('/api/auth', authRoutes);
  app.use('/api/stats', statsRoutes);
  app.use('/api/projects', projectRoutes);
  app.use('/api/volunteers', volunteerRoutes);
  app.use('/api/donations', donationRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/files', fileRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};

export const app = createApp();
export default app;
