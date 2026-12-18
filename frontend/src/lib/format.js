const RUPIAH = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

const NUMBER = new Intl.NumberFormat('id-ID');

export const formatRupiah = (value) => RUPIAH.format(Number(value ?? 0));

export const formatNumber = (value) => NUMBER.format(Number(value ?? 0));

/** Versi ringkas untuk kartu: Rp 12,5 Jt / Rp 1,2 M. */
export const formatRupiahShort = (value) => {
  const n = Number(value ?? 0);
  if (n >= 1_000_000_000) return `Rp\u00A0${(n / 1_000_000_000).toFixed(1).replace('.', ',')}\u00A0M`;
  if (n >= 1_000_000) return `Rp\u00A0${(n / 1_000_000).toFixed(1).replace('.', ',')}\u00A0Jt`;
  return `Rp\u00A0${NUMBER.format(n)}`;
};

export const formatDate = (value) =>
  value
    ? new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(value))
    : '—';

export const formatDateTime = (value) =>
  value
    ? new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(
        new Date(value),
      )
    : '—';

/** Sisa hari sampai deadline. Negatif berarti sudah lewat. */
export const daysUntil = (value) => {
  if (!value) return null;
  const end = new Date(value);
  end.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((end - today) / 86_400_000);
};

export const progressPercent = (collected, target) => {
  const t = Number(target ?? 0);
  if (!t) return 0;
  return Math.min(Math.max(Math.round((Number(collected ?? 0) / t) * 100), 0), 100);
};

/** Sisa kekurangan dana menuju target (tidak pernah negatif). */
export const remainingAmount = (collected, target) => Math.max(0, Number(target ?? 0) - Number(collected ?? 0));

/** Format ukuran file untuk keterangan unggahan. */
export const formatFileSize = (bytes) => {
  const size = Number(bytes ?? 0);
  if (size < 1024 * 1024) return `${Math.max(1, Math.ceil(size / 1024))}\u00A0KB`;
  return `${(size / 1024 / 1024).toFixed(1).replace('.', ',')}\u00A0MB`;
};
