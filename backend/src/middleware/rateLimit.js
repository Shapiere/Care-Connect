import rateLimit from 'express-rate-limit';
import env from '../config/env.js';

const build = (options) =>
  rateLimit({
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    // Rate limit dimatikan saat test supaya suite tidak flaky karena kuota habis.
    skip: () => env.isTest,
    handler: (req, res) =>
      res.status(429).json({
        status: 'error',
        message: 'Terlalu banyak permintaan. Coba lagi beberapa saat lagi.',
      }),
    ...options,
  });

/** Login & register: target utama credential stuffing / brute force. */
export const authLimiter = build({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
});

/** Endpoint yang menulis data atau menerima file. */
export const writeLimiter = build({
  windowMs: 15 * 60 * 1000,
  limit: 60,
});

/** Jaring pengaman untuk seluruh API. */
export const globalLimiter = build({
  windowMs: 15 * 60 * 1000,
  limit: 600,
});
