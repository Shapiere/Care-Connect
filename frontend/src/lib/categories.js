/**
 * Kategori project sesuai enum Prisma.
 * Seluruh pasangan warna bg/color dipilih agar memenuhi rasio kontras WCAG AA (>= 4.5:1)
 * dan selaras dengan palet Atlas Aksi Nusantara.
 */
export const CATEGORIES = [
  { value: 'PENDIDIKAN', label: 'Pendidikan', bg: '#e8f1f8', color: '#164e78' },
  { value: 'KESEHATAN', label: 'Kesehatan', bg: '#fceef0', color: '#9f1239' },
  { value: 'LINGKUNGAN', label: 'Lingkungan', bg: '#e6f5f0', color: '#085e48' },
  { value: 'BENCANA_ALAM', label: 'Bencana Alam', bg: '#fef2f2', color: '#b91c1c' },
  { value: 'SOSIAL', label: 'Sosial & Kemanusiaan', bg: '#fef3c7', color: '#92400e' },
  { value: 'PANTI_ASUHAN', label: 'Panti Asuhan', bg: '#eef2f7', color: '#2d4a6b' },
  { value: 'INFRASTRUKTUR', label: 'Infrastruktur', bg: '#e6f4f7', color: '#0f5466' },
  { value: 'LAINNYA', label: 'Lainnya', bg: '#e9efef', color: '#344950' },
];

const BY_VALUE = Object.fromEntries(CATEGORIES.map((c) => [c.value, c]));

export const categoryLabel = (value) => BY_VALUE[value]?.label ?? 'Lainnya';

export const categoryStyle = (value) => {
  const c = BY_VALUE[value] ?? BY_VALUE.LAINNYA;
  return { background: c.bg, color: c.color };
};
