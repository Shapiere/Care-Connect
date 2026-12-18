import { randomUUID } from 'node:crypto';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { ensureUploadDir } from '../src/services/fileStorage.js';

/**
 * Pembuat gambar demo untuk seed.
 *
 * Kampanye bawaan memuat foto dokumenter offline dari `prisma/seed-assets/<id>.jpg`
 * lalu di-encode ulang oleh sharp menjadi PNG raster `<uuid>.png` di folder upload
 * agar deterministik tanpa ketergantungan internet. Jika aset foto belum tersedia
 * (mis. untuk kampanye tambahan), fungsi fallback ke template SVG topografis
 * bernuansa Atlas Aksi Nusantara yang juga dirender menjadi PNG raster.
 */

const SEED_ASSETS_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'seed-assets');
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const SANS = "'Segoe UI', 'Noto Sans', 'DejaVu Sans', 'Liberation Sans', Arial, sans-serif";
const MONO = "'Consolas', 'DejaVu Sans Mono', 'Liberation Mono', monospace";

/**
 * Hanya file dengan pola nama buatan aplikasi yang boleh dihapus saat seed ulang,
 * supaya berkas lain yang kebetulan ada di folder upload tidak ikut terhapus.
 */
const GENERATED_NAME = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/;

const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

/** Teks dari data ikut masuk ke dokumen XML, jadi karakter markup harus dinetralkan. */
const escapeXml = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[char],
  );

const truncate = (text, max) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text);

const formatRupiah = (amount) => `Rp ${new Intl.NumberFormat('id-ID').format(Math.round(Number(amount)))}`;

/** Tanggal dirakit manual agar hasilnya tidak bergantung pada kelengkapan data ICU mesin. */
const formatWaktu = (date) => {
  const jam = String(date.getHours()).padStart(2, '0');
  const menit = String(date.getMinutes()).padStart(2, '0');
  return `${date.getDate()} ${BULAN[date.getMonth()]} ${date.getFullYear()} · ${jam}:${menit} WIB`;
};

/** FNV-1a — dipakai untuk menurunkan komposisi dari id, bukan untuk keperluan keamanan. */
const hashString = (value) => {
  let hash = 0x811c9dc5;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
};

/**
 * PRNG bersumber angka, bukan Math.random().
 *
 * Komposisi gambar harus sama persis setiap kali seed dijalankan: gambar acak
 * membuat perubahan visual mustahil ditinjau dan menyulitkan reproduksi bug.
 */
const seededRandom = (seed) => {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/**
 * Template fallback per kategori bernuansa Atlas Aksi Nusantara (Deep Archipelago
 * Sea, Verified Emerald, Maritime Beacon Amber). Hanya dipakai jika aset foto
 * offline di `prisma/seed-assets/<id>.jpg` tidak tersedia.
 */
const CATEGORY_TEMPLATES = {
  PENDIDIKAN: {
    label: 'Pendidikan',
    from: '#0D2933',
    to: '#1A4B5C',
    accent: '#0D7A5F',
    icon: `
      <path d="M2 8.4 L12 3.4 L22 8.4 L12 13.4 Z" />
      <path d="M6.2 10.6 V16.2 C6.2 16.2 8.6 18.4 12 18.4 C15.4 18.4 17.8 16.2 17.8 16.2 V10.6" />
      <path d="M21.4 8.7 V14.6" />`,
  },
  KESEHATAN: {
    label: 'Kesehatan',
    from: '#0D2933',
    to: '#0D7A5F',
    accent: '#D97706',
    icon: `
      <path d="M12 20.6 C12 20.6 3.2 15.2 3.2 9.4 A4.3 4.3 0 0 1 12 6.8 A4.3 4.3 0 0 1 20.8 9.4 C20.8 15.2 12 20.6 12 20.6 Z" />
      <path d="M6.6 12.2 H9.4 L10.9 9.3 L13.2 14.8 L14.7 12.2 H17.4" />`,
  },
  LINGKUNGAN: {
    label: 'Lingkungan',
    from: '#0A2E2A',
    to: '#0D7A5F',
    accent: '#5EEAD4',
    icon: `
      <path d="M20.4 3.6 C20.4 3.6 8.2 3.2 5.6 9.9 C3.5 15.3 9 19.2 12.8 18.3 C18.4 17 20.4 9.8 20.4 3.6 Z" />
      <path d="M7.2 20.4 C9.4 15 13.6 11.2 17.8 9" />`,
  },
  BENCANA_ALAM: {
    label: 'Bencana Alam',
    from: '#0D2933',
    to: '#1E4250',
    accent: '#D97706',
    icon: `
      <path d="M12 2.8 L19.4 12.2 H4.6 Z" />
      <path d="M12 6.6 V9.2" />
      <path d="M12 10.9 V11" />
      <path d="M2.6 16.4 q2.4 -2.1 4.8 0 t4.8 0 t4.8 0 t4.8 0" />
      <path d="M2.6 20.4 q2.4 -2.1 4.8 0 t4.8 0 t4.8 0 t4.8 0" />`,
  },
  SOSIAL: {
    label: 'Sosial',
    from: '#0D2933',
    to: '#144D57',
    accent: '#D97706',
    icon: `
      <circle cx="12" cy="7.2" r="3.2" />
      <path d="M5.6 20 C5.6 16.2 8.5 13.6 12 13.6 C15.5 13.6 18.4 16.2 18.4 20" />
      <circle cx="4.2" cy="10" r="2.2" />
      <path d="M1.4 18.4 C1.4 15.9 2.6 14.4 4.6 14" />
      <circle cx="19.8" cy="10" r="2.2" />
      <path d="M22.6 18.4 C22.6 15.9 21.4 14.4 19.4 14" />`,
  },
  PANTI_ASUHAN: {
    label: 'Panti Asuhan',
    from: '#102F3B',
    to: '#1F5663',
    accent: '#D97706',
    icon: `
      <path d="M2.6 11.2 L12 3.2 L21.4 11.2" />
      <path d="M5.2 9.4 V20.6 H18.8 V9.4" />
      <path d="M12 18 C12 18 8.6 15.7 8.6 13.7 A1.75 1.75 0 0 1 12 12.9 A1.75 1.75 0 0 1 15.4 13.7 C15.4 15.7 12 18 12 18 Z" />`,
  },
  INFRASTRUKTUR: {
    label: 'Infrastruktur',
    from: '#0D2933',
    to: '#184A5A',
    accent: '#0D7A5F',
    icon: `
      <path d="M1.8 16.6 H22.2" />
      <path d="M12 16.6 V2.8" />
      <path d="M12 4.8 L5.2 16.6" />
      <path d="M12 4.8 L18.8 16.6" />
      <path d="M12 9.6 L7.8 16.6" />
      <path d="M12 9.6 L16.2 16.6" />
      <path d="M2.6 20.8 q2.4 -2 4.8 0 t4.8 0 t4.8 0 t4.8 0" />`,
  },
  LAINNYA: {
    label: 'Lainnya',
    from: '#0D2933',
    to: '#143A47',
    accent: '#0D7A5F',
    icon: `
      <path d="M3.2 10.4 H20.8 V20.8 H3.2 Z" />
      <path d="M2 6.4 H22 V10.4 H2 Z" />
      <path d="M12 6.4 V20.8" />
      <path d="M12 6.4 C12 6.4 10.4 2.6 8.2 2.6 A2 2 0 0 0 8.2 6.4 Z" />
      <path d="M12 6.4 C12 6.4 13.6 2.6 15.8 2.6 A2 2 0 0 1 15.8 6.4 Z" />`,
  },
};

const templateFor = (category) => CATEGORY_TEMPLATES[category] ?? CATEGORY_TEMPLATES.LAINNYA;

/**
 * Fallback kartu project 3:2 bernuansa garis kontur maritim Atlas Aksi Nusantara.
 * Sengaja tanpa teks agar tidak bertabrakan dengan badge kategori di UI atau
 * terpotong pada rasio 16:10 / 16:9.
 */
const projectSvg = ({ id, category }) => {
  const theme = templateFor(category);
  const rand = seededRandom(hashString(`${category}:${id}`));

  const angle = ((25 + rand() * 130) * Math.PI) / 180;
  const [dx, dy] = [Math.cos(angle) / 2, Math.sin(angle) / 2];
  const { from, to, accent } = theme;

  const scale = 10.4 + rand() * 1.4;
  const iconY = 296 + (-12 + rand() * 24);
  const ridgeCx = Math.round(180 + rand() * 540);
  const ridgeCy = Math.round(160 + rand() * 280);

  // Garis kontur topografis konsentris deterministik + titik suar kecil.
  const contours = Array.from({ length: 5 }, (_, idx) => {
    const rx = 140 + idx * 78 + Math.round(rand() * 18);
    const ry = 88 + idx * 52 + Math.round(rand() * 14);
    const rot = Math.round(-18 + rand() * 36);
    const opacity = (0.14 - idx * 0.02).toFixed(3);
    return `<ellipse cx="${ridgeCx}" cy="${ridgeCy}" rx="${rx}" ry="${ry}" transform="rotate(${rot} ${ridgeCx} ${ridgeCy})" fill="none" stroke="#F4F7F6" stroke-width="1.2" opacity="${opacity}" />`;
  }).join('\n    ');

  const beaconX = Math.round(120 + rand() * 660);
  const beaconY = Math.round(96 + rand() * 408);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600" viewBox="0 0 900 600">
  <defs>
    <linearGradient id="bg" x1="${(0.5 - dx).toFixed(3)}" y1="${(0.5 - dy).toFixed(3)}" x2="${(0.5 + dx).toFixed(3)}" y2="${(0.5 + dy).toFixed(3)}">
      <stop offset="0" stop-color="${from}" />
      <stop offset="1" stop-color="${to}" />
    </linearGradient>
    <radialGradient id="glow" cx="${(beaconX / 900).toFixed(3)}" cy="${(beaconY / 600).toFixed(3)}" r="0.55">
      <stop offset="0" stop-color="${accent}" stop-opacity="0.28" />
      <stop offset="1" stop-color="${accent}" stop-opacity="0" />
    </radialGradient>
  </defs>

  <rect width="900" height="600" fill="url(#bg)" />
  <rect width="900" height="600" fill="url(#glow)" />

  <g stroke="#F4F7F6" stroke-opacity="0.06" stroke-width="1">
    <line x1="0" y1="150" x2="900" y2="150" />
    <line x1="0" y1="300" x2="900" y2="300" />
    <line x1="0" y1="450" x2="900" y2="450" />
    <line x1="225" y1="0" x2="225" y2="600" />
    <line x1="450" y1="0" x2="450" y2="600" />
    <line x1="675" y1="0" x2="675" y2="600" />
  </g>

  <g>
    ${contours}
  </g>

  <circle cx="${beaconX}" cy="${beaconY}" r="18" fill="${accent}" opacity="0.16" />
  <circle cx="${beaconX}" cy="${beaconY}" r="5" fill="${accent}" opacity="0.88" />

  <circle cx="450" cy="${iconY.toFixed(1)}" r="158" fill="#0D2933" fill-opacity="0.34" stroke="#F4F7F6" stroke-opacity="0.18" stroke-width="1.5" />
  <g transform="translate(${(450 - 12 * scale).toFixed(1)} ${(iconY - 12 * scale).toFixed(1)}) scale(${scale.toFixed(2)})"
     fill="none" stroke="#F4F7F6" stroke-opacity="0.94" stroke-width="1.25" stroke-linecap="round"
     stroke-linejoin="round">${theme.icon}
  </g>
</svg>`;
};

const PROOF_ROW_TOP = 542;
const PROOF_ROW_STEP = 42;
const proofRowY = (index) => PROOF_ROW_TOP + index * PROOF_ROW_STEP;

/** Bukti transfer 2:3 — meniru tangkapan layar m-banking yang biasa diunggah donatur. */
const proofSvg = ({ amount, donorName, projectTitle, reference, paidAt }) => {
  const rows = [
    ['Jenis Transaksi', 'Transfer Antar Bank'],
    ['Dari', truncate(donorName, 26)],
    ['Rekening Sumber', '•••• •••• 4821'],
    ['Penerima', 'Yayasan CareConnect'],
    ['Berita', truncate(`Donasi ${projectTitle}`, 34)],
  ];

  const rowMarkup = rows
    .map(([label, value], i) => {
      const y = proofRowY(i);
      return `    <text x="76" y="${y}" font-size="16" fill="#64748b">${escapeXml(label)}</text>
    <text x="524" y="${y}" font-size="17" font-weight="600" fill="#0f172a" text-anchor="end">${escapeXml(value)}</text>
    <rect x="76" y="${y + 15}" width="448" height="1" fill="#eef2f7" />`;
    })
    .join('\n');

  const refY = proofRowY(rows.length);
  const statusY = proofRowY(rows.length + 1);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="900" viewBox="0 0 600 900">
  <defs>
    <linearGradient id="wall" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#e2e8f0" />
      <stop offset="1" stop-color="#cbd5e1" />
    </linearGradient>
    <linearGradient id="brand" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#0b3a6b" />
      <stop offset="1" stop-color="#1668ad" />
    </linearGradient>
  </defs>

  <rect width="600" height="900" fill="url(#wall)" />

  <rect x="46" y="60" width="520" height="804" rx="30" fill="#0f172a" opacity="0.14" />
  <rect x="40" y="48" width="520" height="804" rx="30" fill="#ffffff" />

  <g font-family="${SANS}">
    <path d="M40 78 A30 30 0 0 1 70 48 H530 A30 30 0 0 1 560 78 V168 H40 Z" fill="url(#brand)" />
    <circle cx="92" cy="106" r="22" fill="#ffffff" opacity="0.92" />
    <text x="92" y="115" font-size="24" font-weight="700" fill="#0b3a6b" text-anchor="middle">N</text>
    <text x="128" y="102" font-size="25" font-weight="700" fill="#ffffff">BANK NUSA DIGITAL</text>
    <text x="128" y="127" font-size="15" fill="#ffffff" opacity="0.78">Mobile Banking · Bukti Transaksi</text>

    <circle cx="300" cy="232" r="44" fill="#dcfce7" />
    <path d="M280 232 L294 246 L321 219" fill="none" stroke="#16a34a" stroke-width="8" stroke-linecap="round"
          stroke-linejoin="round" />
    <text x="300" y="318" font-size="27" font-weight="700" fill="#15803d" text-anchor="middle">TRANSAKSI BERHASIL</text>
    <text x="300" y="346" font-size="16" fill="#64748b" text-anchor="middle">${escapeXml(formatWaktu(paidAt))}</text>

    <rect x="76" y="378" width="448" height="1" fill="#e2e8f0" />
    <text x="300" y="416" font-size="16" fill="#64748b" text-anchor="middle">Nominal Transfer</text>
    <text x="300" y="470" font-size="46" font-weight="700" fill="#0f172a" text-anchor="middle">${escapeXml(formatRupiah(amount))}</text>
    <rect x="76" y="504" width="448" height="1" fill="#e2e8f0" />

${rowMarkup}
    <text x="76" y="${refY}" font-size="16" fill="#64748b">No. Referensi</text>
    <text x="524" y="${refY}" font-family="${MONO}" font-size="16" font-weight="700" fill="#0f172a" text-anchor="end">${escapeXml(reference)}</text>
    <rect x="76" y="${refY + 15}" width="448" height="1" fill="#eef2f7" />

    <text x="76" y="${statusY}" font-size="16" fill="#64748b">Status</text>
    <rect x="428" y="${statusY - 18}" width="96" height="26" rx="13" fill="#dcfce7" />
    <text x="476" y="${statusY}" font-size="14" font-weight="700" fill="#15803d" text-anchor="middle">BERHASIL</text>

    <text x="300" y="838" font-size="13" fill="#94a3b8" text-anchor="middle">Contoh bukti transfer — data demo CareConnect.</text>
  </g>
</svg>`;
};

const renderPng = async (svg) => {
  const dir = ensureUploadDir();
  // Nama wajib <uuid>.png: hanya pola itu yang diloloskan resolveStoredFile saat file dilayani.
  const filename = `${randomUUID()}.png`;
  await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(path.join(dir, filename));
  return filename;
};

const loadSeedAsset = async (id) => {
  if (typeof id !== 'string' || !UUID_PATTERN.test(id)) return null;
  const assetPath = path.join(SEED_ASSETS_DIR, `${id}.jpg`);
  try {
    return await fsp.readFile(assetPath);
  } catch (error) {
    if (error?.code === 'ENOENT') return null;
    throw error;
  }
};

const renderAssetPng = async (buffer) => {
  const dir = ensureUploadDir();
  // Nama wajib <uuid>.png: hanya pola itu yang diloloskan resolveStoredFile saat file dilayani.
  const filename = `${randomUUID()}.png`;
  await sharp(buffer)
    .rotate()
    .resize(900, 600, { fit: 'cover', position: 'centre' })
    .png({ compressionLevel: 9 })
    .toFile(path.join(dir, filename));
  return filename;
};

/** Kosongkan gambar seed sebelumnya supaya folder upload tidak menumpuk tiap kali seed diulang. */
export const clearGeneratedImages = async () => {
  const dir = ensureUploadDir();
  const stale = (await fsp.readdir(dir)).filter((name) => GENERATED_NAME.test(name));
  await Promise.all(stale.map((name) => fsp.unlink(path.join(dir, name)).catch(() => {})));
  return stale.length;
};

export const generateProjectImage = async ({ id, category }) => {
  const asset = await loadSeedAsset(id);
  if (asset) return renderAssetPng(asset);
  return renderPng(projectSvg({ id, category }));
};

export const generateProofImage = ({ amount, donorName, projectTitle, reference, paidAt }) =>
  renderPng(proofSvg({ amount, donorName, projectTitle, reference, paidAt }));

/** Nomor referensi bergaya bank: TRF + tanggal + 6 digit acak. */
export const buildReference = (date) => {
  const tanggal = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
  return `TRF${tanggal}${String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0')}`;
};
