import prisma from '../config/prisma.js';
import { mimeTypeOf, resolveStoredFile } from '../services/fileStorage.js';
import { forbidden, notFound } from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';

/**
 * File upload TIDAK lagi dilayani lewat express.static.
 *
 * Dulu seluruh isi folder uploads terekspos di /uploads tanpa autentikasi —
 * termasuk screenshot bukti transfer yang memuat nama, nomor rekening, dan
 * kadang saldo donatur. Sekarang setiap file harus melewati pengecekan
 * kepemilikan, dan header respons dipaksa agar browser tidak pernah
 * mengeksekusi isinya sebagai HTML.
 */
const sendImage = (res, absolutePath, filename) => {
  res.setHeader('Content-Type', mimeTypeOf(filename));
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
  res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
  return res.sendFile(absolutePath);
};

/** Gambar project: publik bila project sudah approved, selain itu owner/admin saja. */
export const getProjectImage = asyncHandler(async (req, res) => {
  const { filename } = req.params;

  const absolutePath = resolveStoredFile(filename);
  if (!absolutePath) throw notFound('Gambar tidak ditemukan.');

  const project = await prisma.project.findFirst({
    where: { image_url: filename },
    select: { status: true, owner_id: true },
  });
  if (!project) throw notFound('Gambar tidak ditemukan.');

  if (project.status !== 'approved') {
    const viewer = req.user;
    if (!viewer || (viewer.role !== 'admin' && viewer.id !== project.owner_id)) {
      throw notFound('Gambar tidak ditemukan.');
    }
  }

  return sendImage(res, absolutePath, filename);
});

/** Bukti transfer: hanya admin dan donatur pemilik donasi tersebut. */
export const getDonationProof = asyncHandler(async (req, res) => {
  const { filename } = req.params;

  const absolutePath = resolveStoredFile(filename);
  if (!absolutePath) throw notFound('Bukti transfer tidak ditemukan.');

  const donation = await prisma.donation.findFirst({
    where: { proof_image: filename },
    select: { user_id: true },
  });
  if (!donation) throw notFound('Bukti transfer tidak ditemukan.');

  const viewer = req.user;
  const isOwner = donation.user_id && donation.user_id === viewer.id;
  if (viewer.role !== 'admin' && !isOwner) {
    throw forbidden('Kamu tidak punya akses ke bukti transfer ini.');
  }

  return sendImage(res, absolutePath, filename);
});
