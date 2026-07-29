import request from 'supertest';
import { describe, expect, it } from 'vitest';
import app from '../src/app.js';
import { PROJECT_ID, USER, VOLUNTEER_ID, approvedProject, bearer } from './helpers/fixtures.js';
import { prismaMock } from './helpers/prismaMock.js';

const validApplication = {
  project_id: PROJECT_ID,
  phone: '081234567890',
  reason: 'Saya tinggal di daerah terdampak dan ingin membantu langsung di lapangan.',
};

describe('POST /api/volunteers', () => {
  it('memerlukan autentikasi', async () => {
    const res = await request(app).post('/api/volunteers').send(validApplication);
    expect(res.status).toBe(401);
  });

  it('mendaftarkan relawan dengan status pending', async () => {
    prismaMock.project.findUnique.mockResolvedValue(approvedProject());
    prismaMock.volunteer.create.mockResolvedValue({ id: VOLUNTEER_ID, status: 'pending' });
    prismaMock.notification.create.mockResolvedValue({});

    const res = await request(app).post('/api/volunteers').set('Authorization', bearer(USER)).send(validApplication);

    expect(res.status).toBe(201);

    const data = prismaMock.volunteer.create.mock.calls[0][0].data;
    expect(data.user_id).toBe(USER.id);
    // Status tidak dikirim: default enum di database yang menentukan.
    expect(data).not.toHaveProperty('status');
  });

  it('menerjemahkan unique constraint database menjadi 409, bukan 500', async () => {
    prismaMock.project.findUnique.mockResolvedValue(approvedProject());
    prismaMock.volunteer.create.mockRejectedValue(Object.assign(new Error('Unique constraint'), { code: 'P2002' }));

    const res = await request(app).post('/api/volunteers').set('Authorization', bearer(USER)).send(validApplication);

    expect(res.status).toBe(409);
    expect(res.body.message).toContain('sudah terdaftar');
  });

  it('menolak pendaftaran ke project yang belum disetujui', async () => {
    prismaMock.project.findUnique.mockResolvedValue(approvedProject({ status: 'pending' }));

    const res = await request(app).post('/api/volunteers').set('Authorization', bearer(USER)).send(validApplication);

    expect(res.status).toBe(404);
    expect(prismaMock.volunteer.create).not.toHaveBeenCalled();
  });

  it('menolak pendaftaran setelah deadline lewat', async () => {
    prismaMock.project.findUnique.mockResolvedValue(approvedProject({ deadline: new Date('2020-01-01') }));

    const res = await request(app).post('/api/volunteers').set('Authorization', bearer(USER)).send(validApplication);

    expect(res.status).toBe(400);
    expect(prismaMock.volunteer.create).not.toHaveBeenCalled();
  });

  it('menolak alasan terlalu pendek dan nomor HP tidak valid', async () => {
    const res = await request(app)
      .post('/api/volunteers')
      .set('Authorization', bearer(USER))
      .send({ ...validApplication, phone: '123', reason: 'ok' });

    expect(res.status).toBe(400);
    expect(res.body.errors).toHaveProperty('phone');
    expect(res.body.errors).toHaveProperty('reason');
  });
});

describe('Notifikasi', () => {
  it('hanya menandai dibaca notifikasi milik user itu sendiri', async () => {
    prismaMock.notification.updateMany.mockResolvedValue({ count: 0 });

    const res = await request(app).patch(`/api/notifications/${VOLUNTEER_ID}/read`).set('Authorization', bearer(USER));

    // Kepemilikan diperiksa langsung di klausa WHERE, bukan lewat read terpisah.
    expect(prismaMock.notification.updateMany.mock.calls[0][0].where).toEqual({
      id: VOLUNTEER_ID,
      user_id: USER.id,
    });
    expect(res.status).toBe(404);
  });

  it('endpoint unread-count memerlukan autentikasi', async () => {
    const res = await request(app).get('/api/notifications/unread-count');
    expect(res.status).toBe(401);
  });
});
