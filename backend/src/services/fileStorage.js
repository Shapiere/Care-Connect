import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import env from '../config/env.js';
import { badRequest } from '../utils/AppError.js';

/**
 * Penyimpanan gambar yang di-hardening.
 *
 * Ancaman yang ditutup:
 *  1. Stored XSS — versi lama memakai `path.extname(file.originalname)` sehingga
 *     `evil.html` dengan header Content-Type: image/png tersimpan sebagai .html
 *     lalu dilayani sebagai text/html dari origin yang sama. Sekarang ekstensi
 *     ditentukan dari magic bytes isi file, bukan dari nama/mimetype kiriman client.
 *  2. Path traversal — nama file yang dibaca dari database tetap divalidasi ketat
 *     sebelum dipakai menyusun path (resolveStoredFile).
 *  3. Muatan yang menumpang di dalam gambar — isi file tidak pernah ditulis apa
 *     adanya, selalu di-decode lalu di-encode ulang (lihat reencodeImage).
 */

const IMAGE_SIGNATURES = [
  {
    ext: 'jpg',
    mime: 'image/jpeg',
    matches: (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  },
  {
    ext: 'png',
    mime: 'image/png',
    matches: (b) =>
      b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  },
  {
    ext: 'webp',
    mime: 'image/webp',
    matches: (b) =>
      b.length > 12 && b.subarray(0, 4).toString('ascii') === 'RIFF' && b.subarray(8, 12).toString('ascii') === 'WEBP',
  },
];

export const ALLOWED_MIME_TYPES = IMAGE_SIGNATURES.map((s) => s.mime);

/** Nama file yang kita hasilkan sendiri: <uuid v4>.<ext>. Tidak ada bentuk lain. */
const STORED_NAME_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/;

const uploadRoot = () => path.resolve(process.cwd(), env.UPLOAD_DIR);

export const ensureUploadDir = () => {
  const dir = uploadRoot();
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
};

/** Deteksi tipe gambar sebenarnya dari isi buffer. null jika bukan gambar yang diizinkan. */
export const detectImageType = (buffer) => {
  if (!Buffer.isBuffer(buffer)) return null;
  return IMAGE_SIGNATURES.find((sig) => sig.matches(buffer)) ?? null;
};

/**
 * Tulis ulang gambar dari hasil decode, bukan menyalin byte kiriman client.
 *
 * Magic bytes hanya membuktikan belasan byte pertama; sisa file masih bisa berisi
 * apa saja. Dengan meng-encode ulang, yang tersimpan hanyalah piksel hasil decode:
 *  - Metadata EXIF ikut lenyap — termasuk koordinat GPS yang menempel di foto
 *    donatur dan tidak pernah kita butuhkan, tapi ikut terbaca siapa pun yang
 *    diizinkan membuka bukti transfer.
 *  - File polyglot (satu berkas yang valid sebagai gambar sekaligus HTML/skrip)
 *    kehilangan muatan tumpangannya.
 *  - Bom dekompresi tertahan lebih awal oleh batas piksel bawaan sharp.
 *
 * `rotate()` tanpa argumen menerapkan tag orientasi EXIF sebelum tag itu dibuang,
 * supaya foto dari ponsel tidak berubah miring setelah metadata dihapus.
 */
const reencodeImage = (buffer, ext) => {
  const pipeline = sharp(buffer, { failOn: 'truncated' }).rotate();
  if (ext === 'png') return pipeline.png({ compressionLevel: 9 }).toBuffer();
  if (ext === 'webp') return pipeline.webp({ quality: 82 }).toBuffer();
  return pipeline.jpeg({ quality: 82 }).toBuffer();
};

/**
 * Simpan file upload ke disk. Mengembalikan nama file yang aman untuk disimpan
 * di database. Melempar 400 jika isi file bukan JPEG/PNG/WebP asli.
 */
export const saveUploadedImage = async (file) => {
  if (!file?.buffer) throw badRequest('File tidak terbaca.');

  const detected = detectImageType(file.buffer);
  if (!detected) {
    throw badRequest('Isi file bukan gambar JPEG, PNG, atau WebP yang valid.');
  }

  // Magic bytes cocok tapi isinya rusak/tidak bisa didecode: perlakukan sama seperti bukan gambar.
  let encoded;
  try {
    encoded = await reencodeImage(file.buffer, detected.ext);
  } catch {
    throw badRequest('Isi file bukan gambar JPEG, PNG, atau WebP yang valid.');
  }

  const dir = ensureUploadDir();
  const filename = `${randomUUID()}.${detected.ext}`;
  await fsp.writeFile(path.join(dir, filename), encoded);

  return { filename, mimeType: detected.mime };
};

/**
 * Ubah nama file tersimpan menjadi absolute path yang aman.
 * Menolak apa pun yang tidak cocok pola nama kita (termasuk `..`, separator path,
 * dan null byte), lalu memastikan hasil resolve tetap di dalam folder upload.
 */
export const resolveStoredFile = (filename) => {
  if (typeof filename !== 'string' || !STORED_NAME_PATTERN.test(filename)) return null;

  const dir = uploadRoot();
  const target = path.resolve(dir, filename);
  if (target !== path.join(dir, filename)) return null;

  return fs.existsSync(target) ? target : null;
};

export const mimeTypeOf = (filename) => {
  const ext = path.extname(filename).slice(1).toLowerCase();
  return IMAGE_SIGNATURES.find((s) => s.ext === ext)?.mime ?? 'application/octet-stream';
};

/** Hapus file lama saat gambar project diganti. Kegagalan sengaja diabaikan. */
export const deleteStoredFile = async (filename) => {
  const target = resolveStoredFile(filename);
  if (!target) return;
  await fsp.unlink(target).catch(() => {});
};
