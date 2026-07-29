import jwt from 'jsonwebtoken';

export const ADMIN = { id: '11111111-1111-4111-8111-111111111111', email: 'admin@careconnect.id', role: 'admin' };
export const USER = { id: '22222222-2222-4222-8222-222222222222', email: 'budi@example.com', role: 'user' };
export const OTHER_USER = { id: '33333333-3333-4333-8333-333333333333', email: 'siti@example.com', role: 'user' };

export const PROJECT_ID = 'a1000000-0000-4000-8000-000000000001';
export const DONATION_ID = 'b1000000-0000-4000-8000-000000000001';
export const VOLUNTEER_ID = 'c1000000-0000-4000-8000-000000000001';

export const tokenFor = (user) =>
  jwt.sign({ id: user.id, email: user.email, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1h' });

export const bearer = (user) => `Bearer ${tokenFor(user)}`;

const daysFromNow = (days) => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return d;
};

export const approvedProject = (overrides = {}) => ({
  id: PROJECT_ID,
  title: 'Bantu Korban Banjir Garut',
  description: 'Deskripsi panjang untuk kebutuhan pengujian donasi.',
  category: 'BENCANA_ALAM',
  image_url: null,
  target_donation: '50000000',
  current_donation: '0',
  deadline: daysFromNow(30),
  owner_id: USER.id,
  status: 'approved',
  rejection_reason: null,
  created_at: new Date(),
  updated_at: new Date(),
  ...overrides,
});

/** PNG 1x1 asli (IHDR + IDAT + IEND lengkap) — harus lolos sampai tahap decode. */
export const PNG_BYTES = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000b4944415478da6360000200000500' +
    '01e9fadcd80000000049454e44ae426082',
  'hex',
);

/**
 * Magic bytes PNG yang benar tapi blok IDAT-nya rusak.
 *
 * Pemeriksaan tanda tangan saja meloloskan file seperti ini; yang menahannya adalah
 * tahap decode ulang di saveUploadedImage.
 */
export const CORRUPT_PNG_BYTES = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c6360000002000100' +
    '05fe02fea7e2b4b70000000049454e44ae426082',
  'hex',
);

/** Payload HTML — dipakai untuk menguji upaya stored XSS lewat upload. */
export const HTML_BYTES = Buffer.from('<html><script>fetch("/steal?t="+localStorage.token)</script></html>', 'utf8');
