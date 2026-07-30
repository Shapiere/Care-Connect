import prisma from '../config/prisma.js';

export const createVolunteer = ({ user_id, project_id, phone, reason }) =>
  prisma.volunteer.create({ data: { user_id, project_id, phone, reason } });

export const findVolunteerById = (id) => prisma.volunteer.findUnique({ where: { id } });

/**
 * Daftar relawan yang tampil di halaman project (publik).
 *
 * Hanya nama, status, dan tanggal. Nomor telepon dan alasan pendaftaran adalah
 * data pribadi — sebelumnya keduanya ikut terkirim di endpoint tanpa auth ini.
 */
export const listPublicVolunteersByProject = (project_id) =>
  prisma.volunteer.findMany({
    where: { project_id },
    orderBy: { joined_at: 'desc' },
    select: {
      id: true,
      status: true,
      joined_at: true,
      user: { select: { name: true } },
    },
  });

export const listVolunteersByUser = (user_id) =>
  prisma.volunteer.findMany({
    where: { user_id },
    orderBy: { joined_at: 'desc' },
    include: { project: { select: { id: true, title: true, image_url: true, deadline: true } } },
  });

/** Daftar relawan admin dengan paginasi dan filter status di database. */
export const listAllVolunteersForAdmin = async ({ page = 1, limit = 20, status } = {}) => {
  const where = status ? { status } : {};

  const [items, total] = await Promise.all([
    prisma.volunteer.findMany({
      where,
      orderBy: { joined_at: 'desc' },
      include: {
        user: { select: { id: true, name: true, email: true } },
        project: { select: { id: true, title: true } },
      },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.volunteer.count({ where }),
  ]);

  return { items, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) };
};

export const setVolunteerStatus = (id, status) => prisma.volunteer.update({ where: { id }, data: { status } });

export const countVolunteers = () => prisma.volunteer.count();
