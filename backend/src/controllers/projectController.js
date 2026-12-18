import { countDonationsByProject } from '../models/Donation.js';
import {
  createProject as createProjectRow,
  deleteProject as deleteProjectRow,
  findProjectById,
  listApprovedProjects,
  listProjectsByOwner,
  updateProject as updateProjectRow,
} from '../models/Project.js';
import { createNotification } from '../models/Notification.js';
import { deleteStoredFile, saveUploadedImage } from '../services/fileStorage.js';
import { conflict, forbidden, notFound } from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { created, ok } from '../utils/response.js';

const isAdmin = (user) => user?.role === 'admin';
const isOwner = (user, project) => user?.id === project.owner_id;

export const getAllProjects = asyncHandler(async (req, res) => {
  // `items` dikeluarkan dari meta. Sebelumnya seluruh hasil model dioper apa
  // adanya sebagai meta, sehingga daftar project terkirim dua kali dalam satu
  // response — pemborosan yang paling terasa justru di endpoint publik ini.
  const { search, category, sort, page, limit } = req.query;
  const { items, ...meta } = await listApprovedProjects({ search, category, sort, page, limit });
  return ok(res, items, 'Data project berhasil diambil.', meta);
});

export const getProjectById = asyncHandler(async (req, res) => {
  const project = await findProjectById(req.params.id);
  if (!project) throw notFound('Project tidak ditemukan.');

  // Project yang belum disetujui hanya boleh dilihat pemiliknya dan admin.
  // Sebelumnya siapa pun bisa membuka project pending/rejected lewat URL langsung.
  if (project.status !== 'approved' && !isAdmin(req.user) && !isOwner(req.user, project)) {
    throw notFound('Project tidak ditemukan.');
  }

  return ok(res, project, 'Detail project berhasil diambil.');
});

export const getMyProjects = asyncHandler(async (req, res) => {
  const projects = await listProjectsByOwner(req.user.id);
  return ok(res, projects, 'Daftar galang dana kamu berhasil diambil.');
});

export const createProject = asyncHandler(async (req, res) => {
  const image = req.file ? await saveUploadedImage(req.file) : null;

  const project = await createProjectRow({
    ...req.body,
    owner_id: req.user.id,
    image_url: image?.filename ?? null,
  });

  await createNotification({
    user_id: req.user.id,
    title: 'Galang Dana Menunggu Persetujuan',
    message: `Pengajuan "${project.title}" berhasil dibuat dan sedang ditinjau admin.`,
    type: 'project',
  });

  return created(res, project, 'Galang dana berhasil dibuat dan menunggu persetujuan admin.');
});

export const updateProject = asyncHandler(async (req, res) => {
  const project = await findProjectById(req.params.id);
  if (!project) throw notFound('Project tidak ditemukan.');

  if (!isAdmin(req.user) && !isOwner(req.user, project)) {
    throw forbidden('Kamu hanya bisa mengubah galang dana milikmu sendiri.');
  }

  // Setelah disetujui, isi kampanye dikunci untuk pemilik: donatur sudah
  // menyumbang berdasarkan judul, target, dan cerita yang mereka baca.
  if (!isAdmin(req.user) && project.status === 'approved') {
    throw forbidden('Galang dana yang sudah disetujui tidak bisa diubah. Hubungi admin bila perlu koreksi.');
  }

  const data = { ...req.body };

  if (req.file) {
    const image = await saveUploadedImage(req.file);
    data.image_url = image.filename;
    if (project.image_url) await deleteStoredFile(project.image_url);
  }

  // Pemilik yang memperbaiki pengajuan yang ditolak mengirimkannya kembali untuk ditinjau.
  if (!isAdmin(req.user) && project.status === 'rejected') {
    data.status = 'pending';
    data.rejection_reason = null;
  }

  const updated = await updateProjectRow(project.id, data);
  return ok(res, updated, 'Project berhasil diperbarui.');
});

export const deleteProject = asyncHandler(async (req, res) => {
  const project = await findProjectById(req.params.id);
  if (!project) throw notFound('Project tidak ditemukan.');

  if (!isAdmin(req.user) && !isOwner(req.user, project)) {
    throw forbidden('Kamu hanya bisa menghapus galang dana milikmu sendiri.');
  }

  // Pending/failed donations still contain proof files and audit history.
  const donationCount = await countDonationsByProject(project.id);
  if (donationCount > 0) {
    throw conflict('Project tidak bisa dihapus karena sudah memiliki riwayat donasi.');
  }

  await deleteProjectRow(project.id);
  if (project.image_url) await deleteStoredFile(project.image_url);

  return ok(res, null, 'Project berhasil dihapus.');
});
