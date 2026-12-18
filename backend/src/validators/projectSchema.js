import { z } from 'zod';
import { rupiah, uuid } from './common.js';

export const PROJECT_CATEGORIES = [
  'PENDIDIKAN',
  'KESEHATAN',
  'LINGKUNGAN',
  'BENCANA_ALAM',
  'SOSIAL',
  'PANTI_ASUHAN',
  'INFRASTRUKTUR',
  'LAINNYA',
];

export const PROJECT_SORTS = ['newest', 'ending_soon', 'most_funded'];

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

const futureDate = z.coerce
  .date({ message: 'Format tanggal deadline tidak valid.' })
  .refine((d) => d >= startOfToday(), 'Deadline tidak boleh di masa lalu.');

export const createProjectSchema = z.object({
  title: z.string().trim().min(5, 'Judul minimal 5 karakter.').max(150, 'Judul maksimal 150 karakter.'),
  description: z
    .string()
    .trim()
    .min(20, 'Deskripsi minimal 20 karakter — ceritakan kebutuhannya dengan jelas.')
    .max(5000, 'Deskripsi maksimal 5000 karakter.'),
  category: z.enum(PROJECT_CATEGORIES, { message: 'Kategori tidak valid.' }).default('LAINNYA'),
  target_donation: rupiah(100_000),
  deadline: futureDate,
});

export const updateProjectSchema = z
  .object({
    title: createProjectSchema.shape.title.optional(),
    description: createProjectSchema.shape.description.optional(),
    category: z.enum(PROJECT_CATEGORIES).optional(),
    target_donation: rupiah(100_000).optional(),
    // Saat edit, deadline lama yang sudah lewat boleh dipertahankan.
    deadline: z.coerce.date({ message: 'Format tanggal deadline tidak valid.' }).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, 'Tidak ada perubahan yang dikirim.');

export const listProjectsQuerySchema = z.object({
  search: z.string().trim().max(150).optional(),
  category: z.enum(PROJECT_CATEGORIES).optional(),
  sort: z.enum(PROJECT_SORTS, { message: 'Pilihan urutan tidak valid.' }).default('newest'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

export const projectStatusValueSchema = z.enum(['pending', 'approved', 'rejected'], {
  message: 'Status tidak valid.',
});

export const projectStatusSchema = z
  .object({
    status: projectStatusValueSchema,
    rejection_reason: z.string().trim().max(500).optional(),
  })
  .refine((d) => d.status !== 'rejected' || (d.rejection_reason && d.rejection_reason.length >= 5), {
    message: 'Alasan penolakan wajib diisi (minimal 5 karakter).',
    path: ['rejection_reason'],
  });

export const projectIdParams = z.object({ id: uuid });
