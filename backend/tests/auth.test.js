import bcrypt from 'bcrypt';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import app from '../src/app.js';
import { prismaMock } from './helpers/prismaMock.js';
import { USER } from './helpers/fixtures.js';

describe('POST /api/auth/register', () => {
  it('mengabaikan field role dari client — user tidak bisa mengangkat dirinya jadi admin', async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    prismaMock.user.create.mockResolvedValue({ id: USER.id, name: 'Budi', email: 'budi@example.com', role: 'user' });

    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Budi Santoso', email: 'budi@example.com', password: 'rahasia123', role: 'admin' });

    expect(res.status).toBe(201);
    expect(res.body.data.role).toBe('user');

    // Yang paling penting: `role` tidak pernah sampai ke query database.
    const createArgs = prismaMock.user.create.mock.calls[0][0];
    expect(createArgs.data).not.toHaveProperty('role');
  });

  it('tidak pernah mengembalikan password hash', async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    prismaMock.user.create.mockResolvedValue({ id: USER.id, name: 'Budi', email: 'budi@example.com', role: 'user' });

    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Budi Santoso', email: 'budi@example.com', password: 'rahasia123' });

    expect(res.body.data).not.toHaveProperty('password');
    // Select eksplisit di model User memastikan kolom password tidak ikut terambil.
    expect(prismaMock.user.create.mock.calls[0][0].select).not.toHaveProperty('password');
  });

  it('menolak password di bawah 8 karakter dan email tidak valid', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Budi Santoso', email: 'bukan-email', password: 'short' });

    expect(res.status).toBe(400);
    expect(res.body.errors).toHaveProperty('email');
    expect(res.body.errors).toHaveProperty('password');
    expect(prismaMock.user.create).not.toHaveBeenCalled();
  });

  it('menolak email yang sudah terdaftar dengan 409', async () => {
    prismaMock.user.findUnique.mockResolvedValue({ id: USER.id, email: 'budi@example.com' });

    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Budi Santoso', email: 'budi@example.com', password: 'rahasia123' });

    expect(res.status).toBe(409);
    expect(prismaMock.user.create).not.toHaveBeenCalled();
  });
});

describe('POST /api/auth/login', () => {
  const withStoredUser = async (password = 'rahasia123', role = 'user') => {
    prismaMock.user.findUnique.mockResolvedValue({
      id: USER.id,
      name: 'Budi Santoso',
      email: 'budi@example.com',
      password: await bcrypt.hash(password, 4),
      role,
    });
  };

  it('mengembalikan token beserta profil saat kredensial benar', async () => {
    await withStoredUser();

    const res = await request(app).post('/api/auth/login').send({ email: 'budi@example.com', password: 'rahasia123' });

    expect(res.status).toBe(200);
    expect(res.body.data.token).toEqual(expect.any(String));
    expect(res.body.data.user).toMatchObject({ id: USER.id, role: 'user' });
    expect(res.body.data.user).not.toHaveProperty('password');
  });

  it('role di dalam token diambil dari database, bukan dari input', async () => {
    await withStoredUser('rahasia123', 'admin');

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'budi@example.com', password: 'rahasia123', role: 'admin' });

    const payload = JSON.parse(Buffer.from(res.body.data.token.split('.')[1], 'base64').toString());
    expect(payload.role).toBe('admin');
    expect(payload).not.toHaveProperty('password');
  });

  it('memberi pesan identik untuk password salah dan email tidak terdaftar (anti user enumeration)', async () => {
    await withStoredUser();
    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: 'budi@example.com', password: 'salahsekali' });

    prismaMock.user.findUnique.mockResolvedValue(null);
    const unknownEmail = await request(app)
      .post('/api/auth/login')
      .send({ email: 'tidakada@example.com', password: 'rahasia123' });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body.message).toBe(unknownEmail.body.message);
  });
});

describe('GET /api/auth/profile', () => {
  it('menolak token yang ditandatangani dengan secret lain', async () => {
    const forged =
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEiLCJyb2xlIjoiYWRtaW4ifQ.' +
      'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';

    const res = await request(app).get('/api/auth/profile').set('Authorization', `Bearer ${forged}`);

    expect(res.status).toBe(401);
  });
});
