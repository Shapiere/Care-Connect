import prisma from '../config/prisma.js';

const ownerSelect = { owner: { select: { id: true, name: true } } };

const PROJECT_SORT_ORDER = {
  newest: { created_at: 'desc' },
  ending_soon: [{ deadline: 'asc' }, { created_at: 'desc' }],
  most_funded: [{ current_donation: 'desc' }, { created_at: 'desc' }],
};

/**
 * Daftar project publik. Hanya status `approved` yang pernah keluar dari sini —
 * project pending/rejected tidak boleh bocor ke halaman publik.
 */
export const listApprovedProjects = async ({ search, category, sort = 'newest', page = 1, limit = 12 }) => {
  const where = {
    status: 'approved',
    ...(category ? { category } : {}),
    ...(search
      ? {
          OR: [
            { title: { contains: search, mode: 'insensitive' } },
            { description: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const orderBy = PROJECT_SORT_ORDER[sort] ?? PROJECT_SORT_ORDER.newest;

  const [items, total] = await Promise.all([
    prisma.project.findMany({
      where,
      include: ownerSelect,
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.project.count({ where }),
  ]);

  return { items, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) };
};

export const findProjectById = (id) => prisma.project.findUnique({ where: { id }, include: ownerSelect });

export const listProjectsByOwner = (owner_id) =>
  prisma.project.findMany({
    where: { owner_id },
    orderBy: { created_at: 'desc' },
    include: {
      _count: { select: { donations: { where: { status: 'success' } }, volunteers: true } },
    },
  });

export const createProject = (data) => prisma.project.create({ data, include: ownerSelect });

export const updateProject = (id, data) => prisma.project.update({ where: { id }, data, include: ownerSelect });

export const deleteProject = (id) => prisma.project.delete({ where: { id } });

/**
 * Daftar project untuk panel admin. Filter status dikerjakan di database agar
 * antrean pending tetap akurat di seluruh halaman, bukan hanya halaman aktif.
 */
export const listAllProjectsForAdmin = async ({ page = 1, limit = 20, status } = {}) => {
  const where = status ? { status } : {};

  const [items, total] = await Promise.all([
    prisma.project.findMany({
      where,
      orderBy: { created_at: 'desc' },
      include: {
        owner: { select: { id: true, name: true, email: true } },
        _count: { select: { donations: { where: { status: 'success' } } } },
      },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.project.count({ where }),
  ]);

  return { items, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) };
};

/**
 * Hitung ulang `current_donation` dari donasi berstatus success.
 * Selalu diturunkan dari data donasi, tidak pernah di-increment manual —
 * agar total tidak bisa melenceng saat status donasi diubah bolak-balik.
 */
export const syncProjectFunds = async (project_id, client = prisma) => {
  const { _sum } = await client.donation.aggregate({
    where: { project_id, status: 'success' },
    _sum: { amount: true },
  });

  return client.project.update({
    where: { id: project_id },
    data: { current_donation: _sum.amount ?? 0 },
  });
};
