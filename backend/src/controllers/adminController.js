import prisma from '../config/prisma.js';
import {
  aggregateDonationStats,
  countDonationsByProject,
  listAllDonationsForAdmin,
  findDonationById,
  setDonationStatus,
} from '../models/Donation.js';
import { createNotification } from '../models/Notification.js';
import { listAllProjectsForAdmin } from '../models/Project.js';
import { countUsers } from '../models/User.js';
import { findVolunteerById, listAllVolunteersForAdmin, setVolunteerStatus } from '../models/Volunteer.js';
import { conflict, notFound } from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { formatRupiah } from '../utils/format.js';
import { ok } from '../utils/response.js';

export const getStats = asyncHandler(async (req, res) => {
  const [totalUsers, totalProjects, pendingProjects, totalVolunteers, pendingVolunteers, donationStats] =
    await Promise.all([
      countUsers(),
      prisma.project.count(),
      prisma.project.count({ where: { status: 'pending' } }),
      prisma.volunteer.count(),
      prisma.volunteer.count({ where: { status: 'pending' } }),
      aggregateDonationStats(),
    ]);

  return ok(
    res,
    { totalUsers, totalProjects, pendingProjects, totalVolunteers, pendingVolunteers, ...donationStats },
    'Statistik berhasil diambil.',
  );
});

/**
 * Baris tabel dikirim sebagai `data`, sisa kembalian model menjadi `meta`
 * ({ total, page, limit, totalPages }) — sama seperti GET /api/projects.
 */
export const getAllProjects = asyncHandler(async (req, res) => {
  const { items, ...meta } = await listAllProjectsForAdmin(req.query);
  return ok(res, items, 'Data project berhasil diambil.', meta);
});

export const updateProjectStatus = asyncHandler(async (req, res) => {
  const { status, rejection_reason } = req.body;

  const project = await prisma.project
    .update({
      where: { id: req.params.id },
      data: { status, rejection_reason: status === 'rejected' ? rejection_reason : null },
    })
    .catch((error) => {
      if (error.code === 'P2025') throw notFound('Project tidak ditemukan.');
      throw error;
    });

  if (status !== 'pending') {
    const approved = status === 'approved';
    await createNotification({
      user_id: project.owner_id,
      title: approved ? 'Galang Dana Disetujui' : 'Galang Dana Ditolak',
      message: approved
        ? `Selamat! Galang dana "${project.title}" sudah tayang dan bisa menerima donasi.`
        : `Galang dana "${project.title}" ditolak. Alasan: ${rejection_reason}`,
      type: 'project',
    });
  }

  return ok(res, project, `Status project berhasil diubah menjadi ${status}.`);
});

export const deleteProject = asyncHandler(async (req, res) => {
  // The database also uses ON DELETE RESTRICT to cover a donation created
  // between this friendly validation and the delete query.
  const donationCount = await countDonationsByProject(req.params.id);
  if (donationCount > 0) {
    throw conflict('Project tidak bisa dihapus karena sudah memiliki riwayat donasi.');
  }

  await prisma.project.delete({ where: { id: req.params.id } }).catch((error) => {
    if (error.code === 'P2025') throw notFound('Project tidak ditemukan.');
    throw error;
  });

  return ok(res, null, 'Project berhasil dihapus.');
});

export const getAllDonations = asyncHandler(async (req, res) => {
  const { items, ...meta } = await listAllDonationsForAdmin(req.query);
  return ok(res, items, 'Data donasi berhasil diambil.', meta);
});

/**
 * Satu-satunya jalur untuk mengubah status donasi.
 *
 * Sebelumnya ada endpoint kedua di /api/donations/:id/status yang hanya
 * memerlukan login biasa — user mana pun bisa menandai donasi siapa pun sebagai
 * berhasil, dan jalur itu juga tidak menyinkronkan total dana project.
 */
export const updateDonationStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;

  const existing = await findDonationById(req.params.id);
  if (!existing) throw notFound('Donasi tidak ditemukan.');

  const donation = await setDonationStatus({ id: existing.id, status, verifiedById: req.user.id });

  if (status !== 'pending' && donation.user_id) {
    const success = status === 'success';
    await createNotification({
      user_id: donation.user_id,
      title: success ? 'Donasi Terverifikasi' : 'Donasi Ditolak',
      message: success
        ? `Donasi ${formatRupiah(donation.amount)} sudah diverifikasi. Terima kasih!`
        : `Donasi ${formatRupiah(donation.amount)} tidak dapat diverifikasi. Silakan hubungi admin.`,
      type: 'donation',
    });
  }

  return ok(res, donation, 'Status donasi berhasil diperbarui.');
});

export const getAllVolunteers = asyncHandler(async (req, res) => {
  const { items, ...meta } = await listAllVolunteersForAdmin(req.query);
  return ok(res, items, 'Data relawan berhasil diambil.', meta);
});

export const updateVolunteerStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;

  const existing = await findVolunteerById(req.params.id);
  if (!existing) throw notFound('Data relawan tidak ditemukan.');

  const volunteer = await setVolunteerStatus(existing.id, status);

  if (status !== 'pending') {
    const accepted = status === 'accepted';
    await createNotification({
      user_id: volunteer.user_id,
      title: accepted ? 'Pendaftaran Relawan Diterima' : 'Pendaftaran Relawan Ditolak',
      message: accepted
        ? 'Selamat! Kamu diterima sebagai relawan. Tim kami akan menghubungi via WhatsApp.'
        : 'Mohon maaf, pendaftaranmu sebagai relawan belum bisa kami terima kali ini.',
      type: 'volunteer',
    });
  }

  return ok(res, volunteer, 'Status relawan berhasil diperbarui.');
});
