/**
 * Kategori project.
 *
 * Sebelumnya form pembuatan galang dana mengirim field `category`, tapi kolomnya
 * tidak pernah ada di database dan controller tidak pernah membacanya — dropdown
 * kategori tidak menyimpan apa pun dan badge kategori selalu tampil kosong.
 * Sekarang nilainya adalah enum yang sama persis dengan Prisma.
 */
export const CATEGORIES = [
  { value: 'PENDIDIKAN', label: 'Pendidikan', bg: '#eff6ff', color: '#1d4ed8' },
  { value: 'KESEHATAN', label: 'Kesehatan', bg: '#fdf4ff', color: '#7c3aed' },
  { value: 'LINGKUNGAN', label: 'Lingkungan', bg: '#f0fdf4', color: '#15803d' },
  { value: 'BENCANA_ALAM', label: 'Bencana Alam', bg: '#fff1f2', color: '#e11d48' },
  { value: 'SOSIAL', label: 'Sosial & Kemanusiaan', bg: '#fff7ed', color: '#c2410c' },
  { value: 'PANTI_ASUHAN', label: 'Panti Asuhan', bg: '#fefce8', color: '#92400e' },
  { value: 'INFRASTRUKTUR', label: 'Infrastruktur', bg: '#f0f9ff', color: '#0369a1' },
  { value: 'LAINNYA', label: 'Lainnya', bg: '#f4f4f5', color: '#3f3f46' },
];

const BY_VALUE = Object.fromEntries(CATEGORIES.map((c) => [c.value, c]));

export const categoryLabel = (value) => BY_VALUE[value]?.label ?? 'Lainnya';

export const categoryStyle = (value) => {
  const c = BY_VALUE[value] ?? BY_VALUE.LAINNYA;
  return { background: c.bg, color: c.color };
};
