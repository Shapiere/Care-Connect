import { Prisma } from '@prisma/client';
import prisma from '../config/prisma.js';
import { syncProjectFunds } from './Project.js';

const MAX_SERIALIZATION_RETRIES = 3;

export const createDonation = (data) => prisma.donation.create({ data });

export const findDonationById = (id) => prisma.donation.findUnique({ where: { id } });

/** Jumlah seluruh donasi, termasuk yang masih pending atau telah ditolak. */
export const countDonationsByProject = (project_id) => prisma.donation.count({ where: { project_id } });

export const listDonationsByUser = (user_id) =>
  prisma.donation.findMany({
    where: { user_id },
    include: { project: { select: { id: true, title: true, image_url: true } } },
    orderBy: { created_at: 'desc' },
  });

/**
 * Daftar donatur untuk ditampilkan di halaman project.
 *
 * Endpoint ini publik, jadi kolom yang dipilih dibatasi ketat. Versi sebelumnya
 * mengembalikan row donasi utuh — termasuk guest_email, guest_phone, dan nama
 * file bukti transfer — tanpa autentikasi sama sekali.
 */
export const listPublicDonationsByProject = async (project_id, limit = 20) => {
  const rows = await prisma.donation.findMany({
    where: { project_id, status: 'success' },
    select: {
      id: true,
      amount: true,
      message: true,
      created_at: true,
      guest_name: true,
      user: { select: { name: true } },
    },
    orderBy: { created_at: 'desc' },
    take: limit,
  });

  return rows.map((d) => ({
    id: d.id,
    donor_name: d.user?.name ?? d.guest_name ?? 'Hamba Allah',
    amount: Number(d.amount),
    message: d.message,
    created_at: d.created_at,
  }));
};

/**
 * Daftar donasi untuk panel admin.
 *
 * Tabel donasi adalah yang paling cepat membengkak di aplikasi ini, jadi
 * paginasi dikerjakan di database — bukan dengan memotong array di client.
 * `status` opsional dipakai admin untuk menyaring antrean yang perlu diverifikasi.
 */
export const listAllDonationsForAdmin = async ({ page = 1, limit = 20, status } = {}) => {
  const where = status ? { status } : {};

  const [items, total] = await Promise.all([
    prisma.donation.findMany({
      where,
      orderBy: { created_at: 'desc' },
      include: {
        user: { select: { id: true, name: true, email: true } },
        project: { select: { id: true, title: true } },
        verified_by: { select: { id: true, name: true } },
      },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.donation.count({ where }),
  ]);

  return { items, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) };
};

/**
 * Ubah status donasi dan sinkronkan total dana project dalam satu transaksi.
 *
 * Sebelumnya ada dua jalur terpisah untuk aksi ini dan hanya salah satunya yang
 * memperbarui `current_donation`, sehingga total dana bisa tidak konsisten.
 */
export const setDonationStatus = async ({ id, status, verifiedById }) => {
  for (let attempt = 0; attempt < MAX_SERIALIZATION_RETRIES; attempt += 1) {
    try {
      return await prisma.$transaction(
        async (tx) => {
          const donation = await tx.donation.update({
            where: { id },
            data: {
              status,
              verified_at: status === 'pending' ? null : new Date(),
              verified_by_id: status === 'pending' ? null : verifiedById,
            },
          });

          await syncProjectFunds(donation.project_id, tx);

          return donation;
        },
        // Serializable transactions prevent stale aggregate writes. PostgreSQL
        // reports a competing write as P2034, which is retried below.
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (error) {
      const canRetry = error?.code === 'P2034' && attempt < MAX_SERIALIZATION_RETRIES - 1;
      if (!canRetry) throw error;
    }
  }
};

export const aggregateDonationStats = async () => {
  const [total, successCount, pendingCount, funds] = await Promise.all([
    prisma.donation.count(),
    prisma.donation.count({ where: { status: 'success' } }),
    prisma.donation.count({ where: { status: 'pending' } }),
    prisma.donation.aggregate({ where: { status: 'success' }, _sum: { amount: true } }),
  ]);

  return {
    totalDonations: total,
    successDonations: successCount,
    pendingDonations: pendingCount,
    // Hanya donasi terverifikasi yang dihitung. Versi sebelumnya menjumlahkan
    // semua donasi termasuk yang pending dan ditolak.
    totalFunds: Number(funds._sum.amount ?? 0),
  };
};
