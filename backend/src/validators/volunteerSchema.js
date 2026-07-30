import { z } from 'zod';
import { phone, uuid } from './common.js';

export const joinProjectSchema = z.object({
  project_id: uuid,
  phone,
  reason: z
    .string()
    .trim()
    .min(10, 'Ceritakan alasanmu minimal 10 karakter.')
    .max(1000, 'Alasan maksimal 1000 karakter.'),
});

export const volunteerStatusValueSchema = z.enum(['pending', 'accepted', 'rejected'], {
  message: 'Status harus salah satu dari: pending, accepted, rejected.',
});

export const volunteerStatusSchema = z.object({
  status: volunteerStatusValueSchema,
});

export const projectVolunteersQuerySchema = z.object({
  project_id: uuid,
});
