import { createNotification } from '../models/Notification.js';
import { findProjectById } from '../models/Project.js';
import { createVolunteer, listPublicVolunteersByProject, listVolunteersByUser } from '../models/Volunteer.js';
import { badRequest, conflict, notFound } from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { isPastDeadline } from '../utils/format.js';
import { created, ok } from '../utils/response.js';

export const joinProject = asyncHandler(async (req, res) => {
  const { project_id, phone, reason } = req.body;

  const project = await findProjectById(project_id);
  if (!project || project.status !== 'approved') {
    throw notFound('Project tidak ditemukan atau belum disetujui.');
  }
  if (isPastDeadline(project.deadline)) {
    throw badRequest('Pendaftaran relawan untuk kegiatan ini sudah ditutup.');
  }

  try {
    const volunteer = await createVolunteer({ user_id: req.user.id, project_id, phone, reason });

    await createNotification({
      user_id: req.user.id,
      title: 'Pendaftaran Relawan Terkirim',
      message: `Pendaftaranmu sebagai relawan "${project.title}" sedang ditinjau admin.`,
      type: 'volunteer',
    });

    return created(res, volunteer, 'Berhasil mendaftar sebagai relawan.');
  } catch (error) {
    // Unique constraint (user_id, project_id) di database. Menggantikan pola
    // findFirst-lalu-create yang punya jendela race untuk request bersamaan.
    if (error.code === 'P2002') {
      throw conflict('Kamu sudah terdaftar sebagai relawan di project ini.');
    }
    throw error;
  }
});

/** Daftar relawan publik: nama, status, tanggal. Tanpa nomor HP dan alasan. */
export const getPublicProjectVolunteers = asyncHandler(async (req, res) => {
  const volunteers = await listPublicVolunteersByProject(req.query.project_id);
  return ok(res, volunteers, 'Data relawan berhasil diambil.');
});

export const getMyVolunteerApplications = asyncHandler(async (req, res) => {
  const volunteers = await listVolunteersByUser(req.user.id);
  return ok(res, volunteers, 'Data pendaftaran relawan kamu berhasil diambil.');
});
