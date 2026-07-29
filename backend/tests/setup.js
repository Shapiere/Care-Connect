import fs from 'node:fs';
import path from 'node:path';
import { afterAll, beforeEach, vi } from 'vitest';
import { prismaMock, resetPrismaMock } from './helpers/prismaMock.js';

/**
 * Folder upload dipisah per worker Vitest.
 *
 * Beberapa test menulis file sungguhan agar jalur verifikasi magic bytes
 * benar-benar diuji. Karena file test berjalan paralel, satu folder bersama
 * membuat pembersihan milik satu file menghapus fixture file lain yang masih
 * berjalan. Baris ini harus dieksekusi sebelum src/config/env.js pertama kali
 * di-import — setup file dijalankan sebelum import milik file test.
 */
const uploadDir = path.join('tests', '.tmp-uploads', `worker-${process.env.VITEST_WORKER_ID ?? '0'}`);
process.env.UPLOAD_DIR = uploadDir;

vi.mock('../src/config/prisma.js', () => ({ default: prismaMock, prisma: prismaMock }));

beforeEach(() => {
  resetPrismaMock();
});

afterAll(() => {
  fs.rmSync(path.resolve(process.cwd(), uploadDir), { recursive: true, force: true });
});
