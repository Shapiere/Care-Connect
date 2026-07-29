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
  if (n >= 1_000_000_000) return `Rp ${(n / 1_000_000_000).toFixed(1).replace('.', ',')} M`;
  if (n >= 1_000_000) return `Rp ${(n / 1_000_000).toFixed(1).replace('.', ',')} Jt`;
  return `Rp ${NUMBER.format(n)}`;
};

export const formatDate = (value) =>
  value
    ? new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(value))
    : '-';

export const formatDateTime = (value) =>
  value
    ? new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(
        new Date(value),
      )
    : '-';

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
