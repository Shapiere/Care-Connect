import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import { createUser, findUserByEmail, findUserById } from '../models/User.js';
import { conflict, notFound, unauthorized } from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { created, ok } from '../utils/response.js';

const BCRYPT_ROUNDS = 12;

/**
 * Hash pembanding untuk email yang tidak terdaftar.
 *
 * Tanpa ini, request dengan email tidak terdaftar akan balik jauh lebih cepat
 * daripada email terdaftar dengan password salah — selisih waktu itu cukup
 * untuk menyimpulkan email mana yang punya akun (user enumeration).
 */
const DUMMY_HASH = bcrypt.hashSync('careconnect-timing-equalizer', BCRYPT_ROUNDS);

const signToken = (user) =>
  jwt.sign({ id: user.id, email: user.email, role: user.role }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  if (await findUserByEmail(email)) {
    throw conflict('Email sudah terdaftar.');
  }

  // `role` sengaja tidak pernah dibaca dari request. Akun admin hanya dibuat
  // lewat seed / langsung di database.
  const user = await createUser({
    name,
    email,
    password: await bcrypt.hash(password, BCRYPT_ROUNDS),
  });

  return created(res, user, 'Registrasi berhasil! Silakan login.');
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await findUserByEmail(email);
  const matches = await bcrypt.compare(password, user?.password ?? DUMMY_HASH);

  // Pesan yang sama untuk email tidak terdaftar maupun password salah.
  if (!user || !matches) {
    throw unauthorized('Email atau password salah.');
  }

  return ok(
    res,
    {
      token: signToken(user),
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    },
    'Login berhasil!',
  );
});

export const getProfile = asyncHandler(async (req, res) => {
  const user = await findUserById(req.user.id);
  if (!user) throw notFound('User tidak ditemukan.');

  return ok(res, user, 'Data profil berhasil diambil.');
});
