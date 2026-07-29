import { z } from 'zod';

/**
 * Perhatikan: TIDAK ada field `role` di sini, dan itu disengaja.
 *
 * Versi sebelumnya membaca `role` langsung dari request body sementara halaman
 * register menyediakan dropdown "Daftar Sebagai: Admin" — siapa pun bisa
 * mengangkat dirinya jadi admin. Role hanya boleh diberikan lewat seed/database.
 * Zod di sini melakukan strip, jadi field `role` yang dikirim client dibuang.
 */
export const registerSchema = z.object({
  name: z.string().trim().min(3, 'Nama minimal 3 karakter.').max(100, 'Nama maksimal 100 karakter.'),
  email: z.email({ message: 'Format email tidak valid.' }).trim().toLowerCase().max(254),
  password: z.string().min(8, 'Password minimal 8 karakter.').max(72, 'Password maksimal 72 karakter.'), // batas bcrypt
});

export const loginSchema = z.object({
  email: z.email({ message: 'Format email tidak valid.' }).trim().toLowerCase(),
  password: z.string().min(1, 'Password wajib diisi.'),
});
