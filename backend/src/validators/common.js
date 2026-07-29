import { z } from 'zod';

export const uuid = z.uuid({ message: 'ID tidak valid.' });

export const idParams = z.object({ id: uuid });

/** Nomor HP Indonesia: 08xx, 628xx, atau +628xx. */
export const phone = z
  .string()
  .trim()
  .regex(/^(\+62|62|0)8[1-9][0-9]{6,11}$/, 'Nomor WhatsApp tidak valid (contoh: 081234567890).');

/**
 * Query paginasi standar `?page=&limit=`.
 *
 * `limit` dibatasi 100 supaya satu request tidak bisa dipakai menarik seluruh
 * tabel sekaligus — dengan puluhan ribu baris, response tanpa batas cukup untuk
 * membekukan halaman yang memintanya.
 */
export const pagination = z.object({
  page: z.coerce.number({ message: 'Halaman harus berupa angka.' }).int().min(1, 'Halaman minimal 1.').default(1),
  limit: z.coerce
    .number({ message: 'Limit harus berupa angka.' })
    .int()
    .min(1, 'Limit minimal 1.')
    .max(100, 'Limit maksimal 100.')
    .default(20),
});

/** Nominal rupiah: bilangan bulat, minimal 10 ribu, dibatasi agar tidak overflow Decimal(15,2). */
export const rupiah = (min = 10_000) =>
  z.coerce
    .number({ message: 'Nominal harus berupa angka.' })
    .int('Nominal harus bilangan bulat rupiah.')
    .min(min, `Nominal minimal Rp ${min.toLocaleString('id-ID')}.`)
    .max(10_000_000_000, 'Nominal melebihi batas yang diizinkan.');
