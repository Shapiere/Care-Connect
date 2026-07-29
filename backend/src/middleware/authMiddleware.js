import jwt from 'jsonwebtoken';
import env from '../config/env.js';

const extractToken = (req) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token || null;
};

/**
 * Wajib login. Token yang tidak valid / kedaluwarsa menghasilkan 401.
 * Payload token disimpan di req.user = { id, email, role }.
 */
export const authMiddleware = (req, res, next) => {
  const token = extractToken(req);

  if (!token) {
    return res.status(401).json({ status: 'error', message: 'Akses ditolak. Token tidak ditemukan.' });
  }

  try {
    req.user = jwt.verify(token, env.JWT_SECRET);
    return next();
  } catch (error) {
    const expired = error.name === 'TokenExpiredError';
    return res.status(401).json({
      status: 'error',
      message: expired ? 'Sesi kamu sudah berakhir. Silakan login kembali.' : 'Token tidak valid.',
      code: expired ? 'TOKEN_EXPIRED' : 'TOKEN_INVALID',
    });
  }
};

/**
 * Login opsional — dipakai endpoint yang melayani user login maupun tamu
 * (mis. donasi guest). Token tidak valid diperlakukan sebagai "tidak login",
 * bukan sebagai error.
 */
export const optionalAuthMiddleware = (req, res, next) => {
  const token = extractToken(req);
  req.user = null;

  if (token) {
    try {
      req.user = jwt.verify(token, env.JWT_SECRET);
    } catch {
      req.user = null;
    }
  }

  return next();
};

export default authMiddleware;
