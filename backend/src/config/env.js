import 'dotenv/config';
import { z } from 'zod';

/**
 * Konfigurasi environment yang divalidasi saat proses start.
 *
 * Prinsip: fail fast. Lebih baik server menolak boot daripada berjalan dengan
 * JWT_SECRET default yang bisa ditebak siapa pun yang membaca source code.
 */
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),

  DATABASE_URL: z.string().min(1, 'DATABASE_URL wajib diisi'),

  // 32 karakter minimum: secret pendek membuat brute force HMAC jadi realistis.
  JWT_SECRET: z.string().min(32, 'JWT_SECRET wajib minimal 32 karakter (pakai: openssl rand -hex 32)'),
  JWT_EXPIRES_IN: z.string().default('7d'),

  // Daftar origin yang diizinkan, dipisah koma. Bukan wildcard.
  CORS_ORIGINS: z.string().default('http://localhost:5173'),

  UPLOAD_DIR: z.string().default('uploads'),
  MAX_UPLOAD_BYTES: z.coerce
    .number()
    .int()
    .positive()
    .default(2 * 1024 * 1024),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const details = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
  throw new Error(
    `Konfigurasi environment tidak valid:\n${details}\n\nSalin backend/.env.example ke backend/.env lalu isi nilainya.`,
  );
}

export const env = {
  ...parsed.data,
  corsOrigins: parsed.data.CORS_ORIGINS.split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  isProduction: parsed.data.NODE_ENV === 'production',
  isTest: parsed.data.NODE_ENV === 'test',
};

export default env;
