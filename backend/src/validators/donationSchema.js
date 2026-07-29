import { z } from 'zod';
import { phone, rupiah, uuid } from './common.js';

export const createDonationSchema = z.object({
  project_id: uuid,
  amount: rupiah(10_000),
  message: z.string().trim().max(500, 'Pesan maksimal 500 karakter.').optional(),

  // Field tamu — kelengkapannya diperiksa di controller karena bergantung pada
  // apakah request membawa token yang sah atau tidak.
  guest_name: z.string().trim().min(2).max(100).optional(),
  guest_email: z.email({ message: 'Format email tidak valid.' }).trim().toLowerCase().optional(),
  guest_phone: phone.optional(),
});

export const donationStatusSchema = z.object({
  status: z.enum(['pending', 'success', 'failed'], {
    message: 'Status harus salah satu dari: pending, success, failed.',
  }),
});

export const projectDonationsQuerySchema = z.object({
  project_id: uuid,
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
