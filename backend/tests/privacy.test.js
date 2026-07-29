import request from 'supertest';
import { describe, expect, it } from 'vitest';
import app from '../src/app.js';
import { PROJECT_ID } from './helpers/fixtures.js';
import { prismaMock } from './helpers/prismaMock.js';

/**
 * Endpoint publik tidak boleh membocorkan data kontak.
 *
 * Sebelumnya GET /api/donations/project dan GET /api/volunteers terbuka tanpa
 * autentikasi dan mengembalikan row utuh — email, nomor WhatsApp, alasan
 * pendaftaran, dan nama file bukti transfer semuanya ikut terkirim.
 */

describe('GET /api/donations/project', () => {
  it('tidak mengembalikan email, nomor telepon, atau bukti transfer', async () => {
    prismaMock.donation.findMany.mockResolvedValue([
      {
        id: 'b1000000-0000-4000-8000-000000000001',
        amount: '250000',
        message: 'Semoga bermanfaat.',
        created_at: new Date(),
        guest_name: 'Hamba Allah',
        user: null,
      },
    ]);

    const res = await request(app).get('/api/donations/project').query({ project_id: PROJECT_ID });

    expect(res.status).toBe(200);

    const body = JSON.stringify(res.body);
    for (const leaked of ['guest_email', 'guest_phone', 'proof_image', 'user_id']) {
      expect(body).not.toContain(leaked);
    }
    expect(res.body.data[0]).toEqual({
      id: expect.any(String),
      donor_name: 'Hamba Allah',
      amount: 250000,
      message: 'Semoga bermanfaat.',
      created_at: expect.any(String),
    });
  });

  it('query ke database dibatasi kolom aman dan hanya donasi terverifikasi', async () => {
    prismaMock.donation.findMany.mockResolvedValue([]);

    await request(app).get('/api/donations/project').query({ project_id: PROJECT_ID });

    const args = prismaMock.donation.findMany.mock.calls[0][0];
    expect(args.where).toMatchObject({ project_id: PROJECT_ID, status: 'success' });
    expect(args.select).toBeDefined();
    expect(args.select).not.toHaveProperty('guest_email');
    expect(args.select).not.toHaveProperty('guest_phone');
    expect(args.select).not.toHaveProperty('proof_image');
  });

  it('menolak project_id yang bukan UUID', async () => {
    const res = await request(app).get('/api/donations/project').query({ project_id: '1 OR 1=1' });

    expect(res.status).toBe(400);
    expect(prismaMock.donation.findMany).not.toHaveBeenCalled();
  });
});

describe('GET /api/volunteers', () => {
  it('tidak mengembalikan nomor telepon maupun alasan pendaftaran', async () => {
    prismaMock.volunteer.findMany.mockResolvedValue([
      {
        id: 'c1000000-0000-4000-8000-000000000001',
        status: 'accepted',
        joined_at: new Date(),
        user: { name: 'Budi Santoso' },
      },
    ]);

    const res = await request(app).get('/api/volunteers').query({ project_id: PROJECT_ID });

    expect(res.status).toBe(200);

    const body = JSON.stringify(res.body);
    expect(body).not.toContain('phone');
    expect(body).not.toContain('reason');
    expect(res.body.data[0].user.name).toBe('Budi Santoso');

    const args = prismaMock.volunteer.findMany.mock.calls[0][0];
    expect(args.select).not.toHaveProperty('phone');
    expect(args.select).not.toHaveProperty('reason');
  });
});

describe('Kebocoran detail error', () => {
  it('error internal tidak membocorkan pesan asli ke client', async () => {
    prismaMock.volunteer.findMany.mockRejectedValue(
      new Error('Invalid `prisma.volunteer.findMany()` invocation in /app/src/models/Volunteer.js'),
    );

    const res = await request(app).get('/api/volunteers').query({ project_id: PROJECT_ID });

    expect(res.status).toBe(500);
    expect(res.body.message).toBe('Terjadi kesalahan pada server.');
    expect(JSON.stringify(res.body)).not.toContain('prisma');
    expect(res.body).not.toHaveProperty('error');
    expect(res.body).not.toHaveProperty('stack');
  });
});
