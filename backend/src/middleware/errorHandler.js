import multer from 'multer';
import { ZodError } from 'zod';
import env from '../config/env.js';
import { AppError } from '../utils/AppError.js';

/** Pesan ramah untuk error upload dari multer. */
const MULTER_MESSAGES = {
  LIMIT_FILE_SIZE: `Ukuran file melebihi batas ${Math.round(env.MAX_UPLOAD_BYTES / 1024 / 1024)}MB.`,
  LIMIT_FILE_COUNT: 'Terlalu banyak file diunggah.',
  LIMIT_UNEXPECTED_FILE: 'Field file tidak dikenali.',
};

/** Prisma error code -> respons HTTP yang bermakna. */
const PRISMA_MESSAGES = {
  P2002: [409, 'Data sudah ada dan harus unik.'],
  P2003: [409, 'Data masih direferensikan oleh record lain sehingga tidak bisa diproses.'],
  P2025: [404, 'Data tidak ditemukan.'],
};

export const notFoundHandler = (req, res) => {
  res.status(404).json({ status: 'error', message: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan.` });
};

// Empat argumen wajib: itulah cara Express mengenali sebuah error handler.
export const errorHandler = (err, req, res, next) => {
  if (err instanceof AppError) {
    return res.status(err.status).json({ status: 'error', message: err.message, code: err.code });
  }

  if (err instanceof ZodError) {
    return res.status(400).json({ status: 'error', message: err.issues[0]?.message ?? 'Input tidak valid.' });
  }

  if (err instanceof multer.MulterError) {
    return res.status(400).json({ status: 'error', message: MULTER_MESSAGES[err.code] ?? 'Gagal mengunggah file.' });
  }

  const prisma = PRISMA_MESSAGES[err?.code];
  if (prisma) {
    return res.status(prisma[0]).json({ status: 'error', message: prisma[1] });
  }

  // Sisanya dianggap internal. Detail hanya masuk log server, tidak pernah ke
  // client — pesan Prisma bocor nama tabel/kolom dan stack bocor path filesystem.
  if (!env.isTest) {
    console.error('[unhandled]', req.method, req.originalUrl, err);
  }

  return res.status(500).json({
    status: 'error',
    message: 'Terjadi kesalahan pada server.',
  });
};

export default errorHandler;
