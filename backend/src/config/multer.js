import multer from 'multer';
import env from './env.js';
import { ALLOWED_MIME_TYPES } from '../services/fileStorage.js';
import { badRequest } from '../utils/AppError.js';

/**
 * Memory storage, bukan disk storage.
 *
 * File baru ditulis ke disk setelah isinya diverifikasi lewat magic bytes di
 * services/fileStorage.js. Dengan disk storage, file berbahaya sudah terlanjur
 * mendarat di folder yang dilayani publik sebelum sempat divalidasi.
 *
 * `mimetype` di bawah dikirim oleh client dan mudah dipalsukan — ini hanya
 * penyaring murah lapis pertama, bukan kontrol keamanan yang diandalkan.
 */
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.MAX_UPLOAD_BYTES, files: 1, fields: 20 },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      cb(badRequest('Format file tidak valid. Hanya JPEG, PNG, dan WebP yang diperbolehkan.'));
      return;
    }
    cb(null, true);
  },
});

export default upload;
