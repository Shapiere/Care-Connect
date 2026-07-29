import request from 'supertest';
import { describe, expect, it } from 'vitest';
import app from '../src/app.js';
import { DONATION_ID, HTML_BYTES, PNG_BYTES, PROJECT_ID, USER, approvedProject, bearer } from './helpers/fixtures.js';
import { prismaMock } from './helpers/prismaMock.js';

const postDonation = (fields = {}, { token, file = PNG_BYTES, filename = 'bukti.png', mime = 'image/png' } = {}) => {
  const req = request(app).post('/api/donations');
  if (token) req.set('Authorization', token);

  const body = { project_id: PROJECT_ID, amount: '50000', ...fields };
  for (const [key, value] of Object.entries(body)) {
    if (value !== undefined) req.field(key, String(value));
  }
  if (file) req.attach('proof_image', file, { filename, contentType: mime });

  return req;
};

const mockCreatedDonation = () =>
  prismaMock.donation.create.mockResolvedValue({
    id: DONATION_ID,
    project_id: PROJECT_ID,
    amount: '50000',
    status: 'pending',
  });

describe('POST /api/donations', () => {
  it('menerima donasi valid dari user yang login dan menyimpannya sebagai pending', async () => {
    prismaMock.project.findUnique.mockResolvedValue(approvedProject());
    mockCreatedDonation();
    prismaMock.notification.create.mockResolvedValue({});

    const res = await postDonation({}, { token: bearer(USER) });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('pending');

    // Status tidak pernah diambil dari input client.
    const data = prismaMock.donation.create.mock.calls[0][0].data;
    expect(data).not.toHaveProperty('status');
    expect(data.user_id).toBe(USER.id);
  });

  it('menolak donasi ke project yang belum disetujui admin', async () => {
    prismaMock.project.findUnique.mockResolvedValue(approvedProject({ status: 'pending' }));

    const res = await postDonation({}, { token: bearer(USER) });

    expect(res.status).toBe(404);
    expect(prismaMock.donation.create).not.toHaveBeenCalled();
  });

  it('menolak donasi ke project yang sudah lewat deadline', async () => {
    prismaMock.project.findUnique.mockResolvedValue(approvedProject({ deadline: new Date('2020-01-01') }));

    const res = await postDonation({}, { token: bearer(USER) });

    expect(res.status).toBe(400);
    expect(prismaMock.donation.create).not.toHaveBeenCalled();
  });

  it('menolak donasi tanpa bukti transfer', async () => {
    prismaMock.project.findUnique.mockResolvedValue(approvedProject());

    const res = await postDonation({}, { token: bearer(USER), file: null });

    expect(res.status).toBe(400);
    expect(prismaMock.donation.create).not.toHaveBeenCalled();
  });

  it('menolak nominal di bawah Rp 10.000', async () => {
    const res = await postDonation({ amount: '5000' }, { token: bearer(USER) });

    expect(res.status).toBe(400);
    expect(prismaMock.donation.create).not.toHaveBeenCalled();
  });

  it('menolak nominal negatif dan bukan angka', async () => {
    for (const amount of ['-50000', 'seratus ribu']) {
      const res = await postDonation({ amount }, { token: bearer(USER) });
      expect(res.status).toBe(400);
    }
    expect(prismaMock.donation.create).not.toHaveBeenCalled();
  });

  it('menolak file yang isinya bukan gambar walau Content-Type dipalsukan', async () => {
    prismaMock.project.findUnique.mockResolvedValue(approvedProject());

    const res = await postDonation(
      {},
      { token: bearer(USER), file: HTML_BYTES, filename: 'x.html', mime: 'image/png' },
    );

    expect(res.status).toBe(400);
    expect(prismaMock.donation.create).not.toHaveBeenCalled();
  });
});

describe('POST /api/donations — donatur tamu', () => {
  it('mewajibkan nama, email, dan WhatsApp saat tidak login', async () => {
    prismaMock.project.findUnique.mockResolvedValue(approvedProject());

    const res = await postDonation({ guest_name: 'Andi' });

    expect(res.status).toBe(400);
    expect(prismaMock.donation.create).not.toHaveBeenCalled();
  });

  it('menerima donasi tamu yang lengkap dan menyimpannya tanpa user_id', async () => {
    prismaMock.project.findUnique.mockResolvedValue(approvedProject());
    mockCreatedDonation();

    const res = await postDonation({
      guest_name: 'Andi Wijaya',
      guest_email: 'andi@example.com',
      guest_phone: '081234567890',
    });

    expect(res.status).toBe(201);

    const data = prismaMock.donation.create.mock.calls[0][0].data;
    expect(data.user_id).toBeNull();
    expect(data.guest_email).toBe('andi@example.com');
  });

  it('menolak nomor WhatsApp dengan format tidak valid', async () => {
    const res = await postDonation({
      guest_name: 'Andi Wijaya',
      guest_email: 'andi@example.com',
      guest_phone: '12345',
    });

    expect(res.status).toBe(400);
  });

  it('mengabaikan token yang tidak valid dan memperlakukannya sebagai tamu', async () => {
    prismaMock.project.findUnique.mockResolvedValue(approvedProject());

    const res = await postDonation({}, { token: 'Bearer token-palsu' });

    // Bukan 401: jalur ini memang melayani tamu, tapi syarat data kontak berlaku.
    expect(res.status).toBe(400);
    expect(res.body.message).toContain('tanpa akun');
  });
});

describe('GET /api/donations', () => {
  it('memerlukan autentikasi', async () => {
    const res = await request(app).get('/api/donations');
    expect(res.status).toBe(401);
  });

  it('hanya mengambil donasi milik user yang sedang login', async () => {
    prismaMock.donation.findMany.mockResolvedValue([]);

    await request(app).get('/api/donations').set('Authorization', bearer(USER));

    expect(prismaMock.donation.findMany.mock.calls[0][0].where).toEqual({ user_id: USER.id });
  });
});
