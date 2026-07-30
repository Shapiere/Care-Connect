import { pagination } from './common.js';
import { donationStatusSchema } from './donationSchema.js';
import { projectStatusValueSchema } from './projectSchema.js';
import { volunteerStatusValueSchema } from './volunteerSchema.js';

export const adminProjectsQuerySchema = pagination.extend({
  status: projectStatusValueSchema.optional(),
});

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

export const adminVolunteersQuerySchema = pagination.extend({
  status: volunteerStatusValueSchema.optional(),
});
