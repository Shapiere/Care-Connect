import request from 'supertest';
import { describe, expect, it } from 'vitest';
import app from '../src/app.js';
import { ADMIN, OTHER_USER, PROJECT_ID, USER, approvedProject, bearer } from './helpers/fixtures.js';
import { prismaMock } from './helpers/prismaMock.js';

const futureDate = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};

const validProject = {
  title: 'Bantu Korban Banjir Garut',
  description: 'Dana digunakan untuk kebutuhan pokok dan perbaikan rumah warga terdampak banjir.',
  category: 'BENCANA_ALAM',
  target_donation: '50000000',
  deadline: futureDate(30),
};

describe('GET /api/projects', () => {
  it('hanya mengembalikan project yang sudah disetujui', async () => {
    prismaMock.project.findMany.mockResolvedValue([]);
    prismaMock.project.count.mockResolvedValue(0);

    await request(app).get('/api/projects');

    expect(prismaMock.project.findMany.mock.calls[0][0].where).toMatchObject({ status: 'approved' });
  });

  it('menyertakan metadata paginasi', async () => {
    prismaMock.project.findMany.mockResolvedValue([approvedProject()]);
    prismaMock.project.count.mockResolvedValue(25);

    const res = await request(app).get('/api/projects').query({ page: 2, limit: 12 });

    expect(res.body.meta).toEqual({ total: 25, page: 2, limit: 12, totalPages: 3 });
    // Daftar project tidak boleh ikut terbawa di meta — kalau ikut, setiap
    // response memuat baris yang sama dua kali.
    expect(res.body.meta).not.toHaveProperty('items');
    expect(prismaMock.project.findMany.mock.calls[0][0]).toMatchObject({ skip: 12, take: 12 });
  });

  it('mengurutkan default berdasarkan terbaru (newest)', async () => {
    prismaMock.project.findMany.mockResolvedValue([]);
    prismaMock.project.count.mockResolvedValue(0);

    const res = await request(app).get('/api/projects');

    expect(res.status).toBe(200);
    expect(prismaMock.project.findMany.mock.calls[0][0].orderBy).toEqual({ created_at: 'desc' });
  });

  it('mendukung pengurutan ending_soon berdasarkan tenggat terdekat', async () => {
    prismaMock.project.findMany.mockResolvedValue([]);
    prismaMock.project.count.mockResolvedValue(0);

    const res = await request(app).get('/api/projects').query({ sort: 'ending_soon' });

    expect(res.status).toBe(200);
    expect(prismaMock.project.findMany.mock.calls[0][0].orderBy).toEqual([{ deadline: 'asc' }, { created_at: 'desc' }]);
  });

  it('mendukung pengurutan most_funded berdasarkan dana terkumpul terbesar', async () => {
    prismaMock.project.findMany.mockResolvedValue([]);
    prismaMock.project.count.mockResolvedValue(0);

    const res = await request(app).get('/api/projects').query({ sort: 'most_funded' });

    expect(res.status).toBe(200);
    expect(prismaMock.project.findMany.mock.calls[0][0].orderBy).toEqual([
      { current_donation: 'desc' },
      { created_at: 'desc' },
    ]);
  });

  it('menolak nilai sort yang tidak valid', async () => {
    const res = await request(app).get('/api/projects').query({ sort: 'random_sql' });

    expect(res.status).toBe(400);
    expect(prismaMock.project.findMany).not.toHaveBeenCalled();
  });
});

describe('GET /api/projects/:id', () => {
  it('menyembunyikan project yang belum disetujui dari pengunjung anonim', async () => {
    prismaMock.project.findUnique.mockResolvedValue(approvedProject({ status: 'pending' }));

    const res = await request(app).get(`/api/projects/${PROJECT_ID}`);

    expect(res.status).toBe(404);
  });

  it('menyembunyikannya juga dari user lain yang login', async () => {
    prismaMock.project.findUnique.mockResolvedValue(approvedProject({ status: 'pending' }));

    const res = await request(app).get(`/api/projects/${PROJECT_ID}`).set('Authorization', bearer(OTHER_USER));

    expect(res.status).toBe(404);
  });

  it('tetap bisa dilihat oleh pemiliknya', async () => {
    prismaMock.project.findUnique.mockResolvedValue(approvedProject({ status: 'pending' }));

    const res = await request(app).get(`/api/projects/${PROJECT_ID}`).set('Authorization', bearer(USER));

    expect(res.status).toBe(200);
  });

  it('menolak id yang bukan UUID', async () => {
    const res = await request(app).get('/api/projects/bukan-uuid');

    expect(res.status).toBe(400);
    expect(prismaMock.project.findUnique).not.toHaveBeenCalled();
  });
});

describe('POST /api/projects', () => {
  it('memerlukan autentikasi', async () => {
    const res = await request(app).post('/api/projects').send(validProject);
    expect(res.status).toBe(401);
  });

  it('memaksa status pending dan owner dari token, bukan dari input', async () => {
    prismaMock.project.create.mockResolvedValue(approvedProject({ status: 'pending' }));
    prismaMock.notification.create.mockResolvedValue({});

    const res = await request(app)
      .post('/api/projects')
      .set('Authorization', bearer(USER))
      .send({ ...validProject, status: 'approved', owner_id: OTHER_USER.id, current_donation: 999_999 });

    expect(res.status).toBe(201);

    const data = prismaMock.project.create.mock.calls[0][0].data;
    expect(data.owner_id).toBe(USER.id);
    expect(data).not.toHaveProperty('status');
    expect(data).not.toHaveProperty('current_donation');
  });

  it('menolak deadline di masa lalu', async () => {
    const res = await request(app)
      .post('/api/projects')
      .set('Authorization', bearer(USER))
      .send({ ...validProject, deadline: '2020-01-01' });

    expect(res.status).toBe(400);
    expect(prismaMock.project.create).not.toHaveBeenCalled();
  });

  it('menolak kategori di luar daftar enum', async () => {
    const res = await request(app)
      .post('/api/projects')
      .set('Authorization', bearer(USER))
      .send({ ...validProject, category: 'KRIPTO' });

    expect(res.status).toBe(400);
  });
});

describe('PUT /api/projects/:id', () => {
  it('menolak user yang bukan pemilik maupun admin', async () => {
    prismaMock.project.findUnique.mockResolvedValue(approvedProject({ status: 'pending' }));

    const res = await request(app)
      .put(`/api/projects/${PROJECT_ID}`)
      .set('Authorization', bearer(OTHER_USER))
      .send({ title: 'Judul yang diambil alih' });

    expect(res.status).toBe(403);
    expect(prismaMock.project.update).not.toHaveBeenCalled();
  });

  it('mengizinkan pemilik memperbaiki pengajuannya yang masih pending', async () => {
    prismaMock.project.findUnique.mockResolvedValue(approvedProject({ status: 'pending' }));
    prismaMock.project.update.mockResolvedValue(approvedProject());

    const res = await request(app)
      .put(`/api/projects/${PROJECT_ID}`)
      .set('Authorization', bearer(USER))
      .send({ title: 'Judul yang sudah diperbaiki' });

    expect(res.status).toBe(200);
  });

  it('mengunci kampanye yang sudah disetujui dari perubahan oleh pemilik', async () => {
    prismaMock.project.findUnique.mockResolvedValue(approvedProject({ status: 'approved' }));

    const res = await request(app)
      .put(`/api/projects/${PROJECT_ID}`)
      .set('Authorization', bearer(USER))
      .send({ target_donation: '1000000000' });

    expect(res.status).toBe(403);
    expect(prismaMock.project.update).not.toHaveBeenCalled();
  });

  it('mengembalikan pengajuan yang ditolak ke antrian review setelah diperbaiki', async () => {
    prismaMock.project.findUnique.mockResolvedValue(
      approvedProject({ status: 'rejected', rejection_reason: 'Deskripsi kurang jelas' }),
    );
    prismaMock.project.update.mockResolvedValue(approvedProject({ status: 'pending' }));

    await request(app)
      .put(`/api/projects/${PROJECT_ID}`)
      .set('Authorization', bearer(USER))
      .send({ description: 'Deskripsi baru yang jauh lebih rinci dan menjelaskan penggunaan dana.' });

    const data = prismaMock.project.update.mock.calls[0][0].data;
    expect(data.status).toBe('pending');
    expect(data.rejection_reason).toBeNull();
  });
});

describe('DELETE /api/projects/:id', () => {
  it('menolak penghapusan project yang sudah menerima donasi terverifikasi', async () => {
    prismaMock.project.findUnique.mockResolvedValue(approvedProject());
    prismaMock.donation.count.mockResolvedValue(3);

    const res = await request(app).delete(`/api/projects/${PROJECT_ID}`).set('Authorization', bearer(ADMIN));

    expect(res.status).toBe(409);
    expect(prismaMock.project.delete).not.toHaveBeenCalled();
  });

  it('mengizinkan penghapusan ketika belum ada donasi terverifikasi', async () => {
    prismaMock.project.findUnique.mockResolvedValue(approvedProject());
    prismaMock.donation.count.mockResolvedValue(0);
    prismaMock.project.delete.mockResolvedValue({});

    const res = await request(app).delete(`/api/projects/${PROJECT_ID}`).set('Authorization', bearer(ADMIN));

    expect(res.status).toBe(200);
  });
});

describe('PUT /api/admin/projects/:id/status', () => {
  it('mewajibkan alasan saat menolak pengajuan', async () => {
    const res = await request(app)
      .put(`/api/admin/projects/${PROJECT_ID}/status`)
      .set('Authorization', bearer(ADMIN))
      .send({ status: 'rejected' });

    expect(res.status).toBe(400);
    expect(prismaMock.project.update).not.toHaveBeenCalled();
  });

  it('menyimpan alasan penolakan dan mengirim notifikasi ke pemilik', async () => {
    prismaMock.project.update.mockResolvedValue(approvedProject({ status: 'rejected' }));
    prismaMock.notification.create.mockResolvedValue({});

    const res = await request(app)
      .put(`/api/admin/projects/${PROJECT_ID}/status`)
      .set('Authorization', bearer(ADMIN))
      .send({ status: 'rejected', rejection_reason: 'Dokumen pendukung belum dilampirkan.' });

    expect(res.status).toBe(200);
    expect(prismaMock.notification.create.mock.calls[0][0].data.user_id).toBe(USER.id);
  });
});
