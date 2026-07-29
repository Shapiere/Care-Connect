export const formatRupiah = (value) => `Rp ${Number(value ?? 0).toLocaleString('id-ID')}`;

/** Deadline disimpan sebagai DATE; bandingkan pada batas hari, bukan jam. */
export const isPastDeadline = (deadline) => {
  if (!deadline) return false;
  const end = new Date(deadline);
  end.setHours(23, 59, 59, 999);
  return end.getTime() < Date.now();
};
