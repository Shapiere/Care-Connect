import prisma from '../config/prisma.js';

/** Kolom yang aman dikirim ke client — password tidak pernah termasuk. */
export const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  created_at: true,
};

export const findUserByEmail = (email) => prisma.user.findUnique({ where: { email } });

export const findUserById = (id) => prisma.user.findUnique({ where: { id }, select: publicUserSelect });

export const createUser = (data) => prisma.user.create({ data, select: publicUserSelect });

export const countUsers = () => prisma.user.count();
