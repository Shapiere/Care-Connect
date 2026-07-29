import {
  countUnreadNotifications,
  listNotificationsByUser,
  markAllNotificationsRead,
  markNotificationRead,
} from '../models/Notification.js';
import { notFound } from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { ok } from '../utils/response.js';

export const getUserNotifications = asyncHandler(async (req, res) => {
  const [notifications, unread_count] = await Promise.all([
    listNotificationsByUser(req.user.id),
    countUnreadNotifications(req.user.id),
  ]);

  return ok(res, { notifications, unread_count }, 'Notifikasi berhasil diambil.');
});

/** Endpoint ringan untuk badge di navbar — tidak perlu menarik seluruh daftar. */
export const getUnreadCount = asyncHandler(async (req, res) => {
  const unread_count = await countUnreadNotifications(req.user.id);
  return ok(res, { unread_count }, 'Jumlah notifikasi belum dibaca berhasil diambil.');
});

export const markNotificationAsRead = asyncHandler(async (req, res) => {
  const updated = await markNotificationRead(req.params.id, req.user.id);
  if (!updated) throw notFound('Notifikasi tidak ditemukan.');

  const unread_count = await countUnreadNotifications(req.user.id);
  return ok(res, { unread_count }, 'Notifikasi ditandai sebagai dibaca.');
});

export const markAllAsRead = asyncHandler(async (req, res) => {
  const count = await markAllNotificationsRead(req.user.id);
  return ok(res, { marked: count, unread_count: 0 }, 'Semua notifikasi ditandai sebagai dibaca.');
});
