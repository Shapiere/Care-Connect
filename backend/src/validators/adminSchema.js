import { pagination } from './common.js';
import { donationStatusSchema } from './donationSchema.js';

/** Tabel project dan relawan di panel admin hanya perlu paginasi. */
export const adminListQuerySchema = pagination;

/**
 * Tab donasi ikut menerima filter status.
 *
 * Pekerjaan utama admin adalah menghabiskan antrean `pending`; tanpa filter,
 * antrean itu tenggelam di antara donasi yang sudah selesai diverifikasi.
 * Enum-nya dipinjam dari schema verifikasi agar daftar statusnya tidak bercabang.
 */
export const adminDonationsQuerySchema = pagination.extend({
  status: donationStatusSchema.shape.status.optional(),
});
