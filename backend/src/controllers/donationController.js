import { createDonation, listDonationsByUser, listPublicDonationsByProject } from '../models/Donation.js';
import { createNotification } from '../models/Notification.js';
import { findProjectById } from '../models/Project.js';
import { saveUploadedImage } from '../services/fileStorage.js';
import { badRequest, notFound } from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { formatRupiah, isPastDeadline } from '../utils/format.js';
import { created, ok } from '../utils/response.js';

export const createNewDonation = asyncHandler(async (req, res) => {
  const { project_id, amount, message, guest_name, guest_email, guest_phone } = req.body;
  const donor = req.user;

  const project = await findProjectById(project_id);
  if (!project || project.status !== 'approved') {
    // Sebelumnya project_id dipercaya apa adanya, sehingga donasi bisa masuk ke
    // project yang masih pending atau sudah ditolak admin.
    throw notFound('Project tidak ditemukan atau belum disetujui.');
  }
  if (isPastDeadline(project.deadline)) {
    throw badRequest('Galang dana ini sudah melewati tenggat waktu.');
  }

  if (!req.file) {
    throw badRequest('Bukti transfer wajib diunggah.');
  }

  // Donatur tamu harus bisa dihubungi kalau bukti transfernya perlu dikonfirmasi.
  if (!donor && (!guest_name || !guest_email || !guest_phone)) {
    throw badRequest('Nama, email, dan nomor WhatsApp wajib diisi untuk donasi tanpa akun.');
  }

  const proof = await saveUploadedImage(req.file);

  const donation = await createDonation({
    user_id: donor?.id ?? null,
    project_id,
    amount,
    message: message ?? null,
    proof_image: proof.filename,
    guest_name: donor ? null : guest_name,
    guest_email: donor ? null : guest_email,
    guest_phone: donor ? null : guest_phone,
  });

  await createNotification({
    user_id: donor?.id,
    title: 'Donasi Menunggu Verifikasi',
    message: `Donasi ${formatRupiah(amount)} untuk "${project.title}" sedang diverifikasi admin.`,
    type: 'donation',
  });

  return created(
    res,
    { id: donation.id, project_id: donation.project_id, amount: Number(donation.amount), status: donation.status },
    'Donasi berhasil dikirim dan sedang menunggu verifikasi admin.',
  );
});

export const getMyDonations = asyncHandler(async (req, res) => {
  const donations = await listDonationsByUser(req.user.id);
  return ok(res, donations, 'Riwayat donasi berhasil diambil.');
});

/**
 * Daftar donatur publik untuk halaman detail project.
 * Hanya donasi terverifikasi, dan tanpa satu pun kolom kontak.
 */
export const getPublicProjectDonations = asyncHandler(async (req, res) => {
  const { project_id, limit } = req.query;
  const donations = await listPublicDonationsByProject(project_id, limit);
  return ok(res, donations, 'Daftar donatur berhasil diambil.');
});
