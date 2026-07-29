import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import app from '../src/app.js';
import { saveUploadedImage } from '../src/services/fileStorage.js';
import { ADMIN, OTHER_USER, PNG_BYTES, USER, bearer } from './helpers/fixtures.js';
import { prismaMock } from './helpers/prismaMock.js';

/**
 * Bukti transfer bukan file publik.
 *
 * Sebelumnya seluruh folder upload dilayani lewat `express.static('uploads')`
 * tanpa autentikasi, sehingga screenshot m-banking donatur (nama, nomor
 * rekening, kadang saldo) bisa diakses siapa pun yang punya URL-nya.
 */

let proofFilename;

beforeEach(async () => {
  const saved = await saveUploadedImage({ buffer: PNG_BYTES, originalname: 'bukti.png', mimetype: 'image/png' });
  proofFilename = saved.filename;
});

describe('GET /api/files/proofs/:filename', () => {
  it('menolak akses tanpa token', async () => {
    const res = await request(app).get(`/api/files/proofs/${proofFilename}`);

    expect(res.status).toBe(401);
    expect(prismaMock.donation.findFirst).not.toHaveBeenCalled();
  });

  it('menolak user lain yang bukan pemilik donasi', async () => {
    prismaMock.donation.findFirst.mockResolvedValue({ user_id: USER.id });

    const res = await request(app).get(`/api/files/proofs/${proofFilename}`).set('Authorization', bearer(OTHER_USER));

    expect(res.status).toBe(403);
  });

  it('mengizinkan donatur pemilik donasi', async () => {
    prismaMock.donation.findFirst.mockResolvedValue({ user_id: USER.id });

    const res = await request(app).get(`/api/files/proofs/${proofFilename}`).set('Authorization', bearer(USER));

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('image/png');
    // Header ini memastikan browser tidak pernah menafsirkan ulang isi file.
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['content-security-policy']).toContain('sandbox');
  });

  it('mengizinkan admin untuk memverifikasi donasi', async () => {
    prismaMock.donation.findFirst.mockResolvedValue({ user_id: USER.id });

    const res = await request(app).get(`/api/files/proofs/${proofFilename}`).set('Authorization', bearer(ADMIN));

    expect(res.status).toBe(200);
  });

  it('menolak path traversal tanpa menyentuh database', async () => {
    const res = await request(app).get('/api/files/proofs/..%2F..%2F.env').set('Authorization', bearer(ADMIN));

    expect([400, 404]).toContain(res.status);
    expect(prismaMock.donation.findFirst).not.toHaveBeenCalled();
  });
});

describe('GET /api/files/projects/:filename', () => {
  it('gambar project yang sudah approved bisa diakses publik', async () => {
    prismaMock.project.findFirst.mockResolvedValue({ status: 'approved', owner_id: USER.id });

    const res = await request(app).get(`/api/files/projects/${proofFilename}`);

    expect(res.status).toBe(200);
  });

  it('gambar project yang belum approved disembunyikan dari publik', async () => {
    prismaMock.project.findFirst.mockResolvedValue({ status: 'pending', owner_id: USER.id });

    const res = await request(app).get(`/api/files/projects/${proofFilename}`);

    expect(res.status).toBe(404);
  });

  it('pemilik tetap bisa melihat gambar project miliknya yang belum approved', async () => {
    prismaMock.project.findFirst.mockResolvedValue({ status: 'pending', owner_id: USER.id });

    const res = await request(app).get(`/api/files/projects/${proofFilename}`).set('Authorization', bearer(USER));

    expect(res.status).toBe(200);
  });
});
