/**
 * Error yang aman ditampilkan ke client.
 *
 * Semua error lain dianggap internal dan pesannya TIDAK dikirim ke client
 * (lihat middleware/errorHandler.js) supaya detail Prisma/stack tidak bocor.
 */
export class AppError extends Error {
  constructor(status, message, code = undefined) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.expose = true;
  }
}

export const badRequest = (message, code) => new AppError(400, message, code);
export const unauthorized = (message = 'Akses ditolak.') => new AppError(401, message);
export const forbidden = (message = 'Anda tidak punya izin untuk aksi ini.') => new AppError(403, message);
export const notFound = (message = 'Data tidak ditemukan.') => new AppError(404, message);
export const conflict = (message) => new AppError(409, message);

export default AppError;
