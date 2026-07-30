import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import app from '../src/app.js';
import { ADMIN, DONATION_ID, PROJECT_ID, USER, VOLUNTEER_ID, bearer } from './helpers/fixtures.js';
import { prismaMock } from './helpers/prismaMock.js';

/**
 * Kelompok test paling penting di repo ini.
 *
 * Versi sebelumnya punya dua lubang otorisasi: endpoint verifikasi donasi hanya
 * memerlukan login biasa, dan halaman register mengizinkan pendaftaran sebagai
 * admin. Test di bawah mengunci kedua perilaku itu agar tidak bisa kembali.
 */

const donationRow = (overrides = {}) => ({
  id: DONATION_ID,
  user_id: USER.id,
  project_id: PROJECT_ID,
  amount: '150000',
  status: 'pending',
  ...overrides,
});

describe('Verifikasi donasi hanya boleh dilakukan admin', () => {
  it('endpoint lama PATCH /api/donations/:id/status sudah tidak ada', async () => {
    const res = await request(app)
      .patch(`/api/donations/${DONATION_ID}/status`)
      .set('Authorization', bearer(USER))
      .send({ status: 'success' });

    expect(res.status).toBe(404);
    expect(prismaMock.donation.update).not.toHaveBeenCalled();
  });

  it('menolak request tanpa token dengan 401', async () => {
    const res = await request(app).patch(`/api/admin/donations/${DONATION_ID}/status`).send({ status: 'success' });

    expect(res.status).toBe(401);
    expect(prismaMock.donation.update).not.toHaveBeenCalled();
  });

  it('menolak user biasa dengan 403 walau tokennya sah', async () => {
    const res = await request(app)
      .patch(`/api/admin/donations/${DONATION_ID}/status`)
      .set('Authorization', bearer(USER))
      .send({ status: 'success' });

    expect(res.status).toBe(403);
    expect(prismaMock.donation.update).not.toHaveBeenCalled();
  });

  it('mengizinkan admin dan mencatat siapa yang memverifikasi', async () => {
    prismaMock.donation.findUnique.mockResolvedValue(donationRow());
    prismaMock.donation.update.mockResolvedValue(donationRow({ status: 'success' }));
    prismaMock.donation.aggregate.mockResolvedValue({ _sum: { amount: '150000' } });
    prismaMock.project.update.mockResolvedValue({});
    prismaMock.notification.create.mockResolvedValue({});

    const res = await request(app)
      .patch(`/api/admin/donations/${DONATION_ID}/status`)
      .set('Authorization', bearer(ADMIN))
      .send({ status: 'success' });

    expect(res.status).toBe(200);

    const updateArgs = prismaMock.donation.update.mock.calls[0][0];
    expect(updateArgs.data.status).toBe('success');
    expect(updateArgs.data.verified_by_id).toBe(ADMIN.id);
    expect(updateArgs.data.verified_at).toBeInstanceOf(Date);
  });

  it('menyinkronkan total dana project dari donasi berstatus success saja', async () => {
    prismaMock.donation.findUnique.mockResolvedValue(donationRow());
    prismaMock.donation.update.mockResolvedValue(donationRow({ status: 'success' }));
    prismaMock.donation.aggregate.mockResolvedValue({ _sum: { amount: '150000' } });
    prismaMock.project.update.mockResolvedValue({});
    prismaMock.notification.create.mockResolvedValue({});

    await request(app)
      .patch(`/api/admin/donations/${DONATION_ID}/status`)
      .set('Authorization', bearer(ADMIN))
      .send({ status: 'success' });

    expect(prismaMock.donation.aggregate).toHaveBeenCalledWith(
      expect.objectContaining({ where: { project_id: PROJECT_ID, status: 'success' } }),
    );
    expect(prismaMock.project.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: PROJECT_ID }, data: { current_donation: '150000' } }),
    );
  });

  it('menolak nilai status di luar daftar yang sah', async () => {
    const res = await request(app)
      .patch(`/api/admin/donations/${DONATION_ID}/status`)
      .set('Authorization', bearer(ADMIN))
      .send({ status: 'lunas' });

    expect(res.status).toBe(400);
    expect(prismaMock.donation.update).not.toHaveBeenCalled();
  });
});

describe('Verifikasi relawan hanya boleh dilakukan admin', () => {
  it('endpoint lama PATCH /api/volunteers/:id/status sudah tidak ada', async () => {
    const res = await request(app)
      .patch(`/api/volunteers/${VOLUNTEER_ID}/status`)
      .set('Authorization', bearer(ADMIN))
      .send({ status: 'accepted' });

    expect(res.status).toBe(404);
  });

  it('menolak user biasa dengan 403', async () => {
    const res = await request(app)
      .patch(`/api/admin/volunteers/${VOLUNTEER_ID}/status`)
      .set('Authorization', bearer(USER))
      .send({ status: 'accepted' });

    expect(res.status).toBe(403);
    expect(prismaMock.volunteer.update).not.toHaveBeenCalled();
  });

  it('menyimpan status "accepted", bukan "approved"', async () => {
    prismaMock.volunteer.findUnique.mockResolvedValue({ id: VOLUNTEER_ID, user_id: USER.id, status: 'pending' });
    prismaMock.volunteer.update.mockResolvedValue({ id: VOLUNTEER_ID, user_id: USER.id, status: 'accepted' });
    prismaMock.notification.create.mockResolvedValue({});

    const res = await request(app)
      .patch(`/api/admin/volunteers/${VOLUNTEER_ID}/status`)
      .set('Authorization', bearer(ADMIN))
      .send({ status: 'accepted' });

    expect(res.status).toBe(200);
    expect(prismaMock.volunteer.update.mock.calls[0][0].data).toEqual({ status: 'accepted' });
  });
});

describe('Panel admin tertutup untuk non-admin', () => {
  beforeEach(() => {
    prismaMock.user.count.mockResolvedValue(3);
    prismaMock.project.count.mockResolvedValue(8);
    prismaMock.volunteer.count.mockResolvedValue(3);
    prismaMock.donation.count.mockResolvedValue(12);
    prismaMock.donation.aggregate.mockResolvedValue({ _sum: { amount: '325000000' } });
  });

  it.each([
    ['GET', '/api/admin/stats'],
    ['GET', '/api/admin/projects'],
    ['GET', '/api/admin/donations'],
    ['GET', '/api/admin/volunteers'],
  ])('%s %s menolak user biasa dengan 403', async (method, url) => {
    const res = await request(app)[method.toLowerCase()](url).set('Authorization', bearer(USER));
    expect(res.status).toBe(403);
  });

  it('statistik hanya menjumlahkan donasi berstatus success', async () => {
    const res = await request(app).get('/api/admin/stats').set('Authorization', bearer(ADMIN));

    expect(res.status).toBe(200);
    expect(res.body.data.totalFunds).toBe(325_000_000);

    // Bug lama: aggregate dipanggil tanpa filter sehingga donasi pending dan
    // failed ikut dihitung sebagai "dana terkumpul".
    expect(prismaMock.donation.aggregate).toHaveBeenCalledWith(
      expect.objectContaining({ where: { status: 'success' } }),
    );
  });
});

/**
 * Sebelumnya ketiga tabel admin menarik seluruh baris tanpa batas — dengan
 * puluhan ribu donasi, satu kali buka halaman sudah cukup untuk mematikannya.
 */
describe('Paginasi tabel admin', () => {
  const LISTS = [
    ['projects', 'project'],
    ['donations', 'donation'],
    ['volunteers', 'volunteer'],
  ];

  beforeEach(() => {
    for (const [, model] of LISTS) {
      prismaMock[model].findMany.mockResolvedValue([]);
      prismaMock[model].count.mockResolvedValue(0);
    }
  });

  it.each(LISTS)('GET /api/admin/%s membatasi 20 baris saat query kosong', async (path, model) => {
    const res = await request(app).get(`/api/admin/${path}`).set('Authorization', bearer(ADMIN));

    expect(res.status).toBe(200);
    expect(prismaMock[model].findMany.mock.calls[0][0]).toMatchObject({ skip: 0, take: 20 });
  });

  it.each(LISTS)('GET /api/admin/%s menyertakan metadata paginasi', async (path, model) => {
    prismaMock[model].findMany.mockResolvedValue([{ id: 'x' }]);
    prismaMock[model].count.mockResolvedValue(45);

    const res = await request(app)
      .get(`/api/admin/${path}`)
      .query({ page: 3, limit: 5 })
      .set('Authorization', bearer(ADMIN));

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.meta).toEqual({ total: 45, page: 3, limit: 5, totalPages: 9 });
    expect(prismaMock[model].findMany.mock.calls[0][0]).toMatchObject({ skip: 10, take: 5 });
  });

  it.each([
    ['limit di atas batas', { limit: 101 }],
    ['limit nol', { limit: 0 }],
    ['halaman nol', { page: 0 }],
    ['halaman bukan angka', { page: 'dua' }],
  ])('menolak %s dengan 400', async (_label, query) => {
    const res = await request(app).get('/api/admin/donations').query(query).set('Authorization', bearer(ADMIN));

    expect(res.status).toBe(400);
    expect(prismaMock.donation.findMany).not.toHaveBeenCalled();
  });

  it.each(LISTS)('GET /api/admin/%s menyaring antrean pending di database', async (path, model) => {
    prismaMock[model].count.mockResolvedValue(3);

    const res = await request(app)
      .get(`/api/admin/${path}`)
      .query({ status: 'pending' })
      .set('Authorization', bearer(ADMIN));

    expect(res.status).toBe(200);
    expect(prismaMock[model].findMany.mock.calls[0][0].where).toEqual({ status: 'pending' });
    expect(prismaMock[model].count).toHaveBeenCalledWith({ where: { status: 'pending' } });
  });

  it.each(LISTS)('GET /api/admin/%s menolak nilai status yang tidak dikenal', async (path, model) => {
    const res = await request(app)
      .get(`/api/admin/${path}`)
      .query({ status: 'lunas' })
      .set('Authorization', bearer(ADMIN));

    expect(res.status).toBe(400);
    expect(prismaMock[model].findMany).not.toHaveBeenCalled();
  });

  it.each(LISTS)('GET /api/admin/%s tanpa filter status tidak mempersempit query', async (path, model) => {
    await request(app).get(`/api/admin/${path}`).set('Authorization', bearer(ADMIN));

    expect(prismaMock[model].findMany.mock.calls[0][0].where).toEqual({});
  });
});
