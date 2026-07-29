/**
 * Bentuk response konsisten untuk seluruh API:
 *   { status: 'success' | 'error', message, data, meta? }
 *
 * `meta` dipakai untuk info paginasi (total, page, limit, totalPages).
 */
export const ok = (res, data, message = 'Berhasil.', meta = undefined) =>
  res.status(200).json({ status: 'success', message, data, ...(meta ? { meta } : {}) });

export const created = (res, data, message = 'Berhasil dibuat.') =>
  res.status(201).json({ status: 'success', message, data });

/** Serialisasi Prisma Decimal -> number agar client tidak menerima string. */
export const toNumber = (value) => (value === null || value === undefined ? null : Number(value));
