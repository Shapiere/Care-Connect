import prisma from '../config/prisma.js';

/**
 * Notifikasi bersifat pelengkap: kegagalan membuatnya tidak boleh menggagalkan
 * aksi utama (donasi tetap tercatat walau notifikasinya gagal dibuat).
 */
export const createNotification = async (data) => {
  try {
    if (!data.user_id) return null;
    return await prisma.notification.create({ data });
  } catch (error) {
    console.error('[notification] gagal dibuat:', error.message);
    return null;
  }
};

export const listNotificationsByUser = (user_id, limit = 30) =>
  prisma.notification.findMany({
    where: { user_id },
    orderBy: { created_at: 'desc' },
    take: limit,
  });

export const countUnreadNotifications = (user_id) => prisma.notification.count({ where: { user_id, is_read: false } });

/**
 * Update ditulis sebagai updateMany dengan user_id pada klausa where, sehingga
 * kepemilikan diperiksa oleh database dalam satu query — bukan lewat read
 * terpisah yang menyisakan jendela race.
 */
export const markNotificationRead = async (id, user_id) => {
  const { count } = await prisma.notification.updateMany({
    where: { id, user_id },
    data: { is_read: true },
  });
  return count > 0;
};

export const markAllNotificationsRead = async (user_id) => {
  const { count } = await prisma.notification.updateMany({
    where: { user_id, is_read: false },
    data: { is_read: true },
  });
  return count;
};
