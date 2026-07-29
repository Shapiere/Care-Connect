import prisma from '../config/prisma.js';
import asyncHandler from '../utils/asyncHandler.js';
import { ok } from '../utils/response.js';

/**
 * Statistik publik untuk landing page.
 *
 * Sebelumnya angka di halaman Beranda dan Tentang Kami ditulis manual
 * ("5.000+ donatur", "Rp 2M+ tersalurkan"). Di portfolio, angka yang tidak bisa
 * dibuktikan justru mengurangi kredibilitas — jadi sekarang diambil dari data asli.
 */
export const getPublicStats = asyncHandler(async (req, res) => {
  const [activeProjects, funds, donors, volunteers] = await Promise.all([
    prisma.project.count({ where: { status: 'approved' } }),
    prisma.donation.aggregate({ where: { status: 'success' }, _sum: { amount: true } }),
    prisma.donation.findMany({
      where: { status: 'success' },
      distinct: ['user_id', 'guest_email'],
      select: { id: true },
    }),
    prisma.volunteer.count({ where: { status: 'accepted' } }),
  ]);

  return ok(
    res,
    {
      activeProjects,
      totalFunds: Number(funds._sum.amount ?? 0),
      totalDonors: donors.length,
      totalVolunteers: volunteers,
    },
    'Statistik publik berhasil diambil.',
  );
});
