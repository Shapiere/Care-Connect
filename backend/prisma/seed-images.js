import { randomUUID } from 'node:crypto';
import fsp from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { ensureUploadDir } from '../src/services/fileStorage.js';

/**
 * Pembuat gambar demo untuk seed.
 *
 * Kenapa digambar sendiri, bukan mengunduh foto stok: repo tidak perlu menampung
 * binary berlisensi tidak jelas, dan hasilnya deterministik — seed bisa jalan di
 * mesin mana pun tanpa koneksi internet. Template ditulis sebagai SVG lalu
 * dirender sharp menjadi PNG raster, karena SVG sengaja tidak termasuk format
 * yang diizinkan fileStorage (SVG bisa memuat <script>).
 */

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

/** Geser rona di ruang HSL supaya warnanya tetap terbaca sebagai keluarga kategori yang sama. */
const shiftHue = (hex, degrees) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const lightness = (max + min) / 2;
  const delta = max - min;
  const saturation = delta === 0 ? 0 : delta / (1 - Math.abs(2 * lightness - 1));

  let hue = 0;
  if (delta !== 0) {
    if (max === r) hue = ((g - b) / delta) % 6;
    else if (max === g) hue = (b - r) / delta + 2;
    else hue = (r - g) / delta + 4;
  }
  hue = (hue * 60 + degrees + 720) % 360;

  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const second = chroma * (1 - Math.abs(((hue / 60) % 2) - 1));
  const base = [
    [chroma, second, 0],
    [second, chroma, 0],
    [0, chroma, second],
    [0, second, chroma],
    [second, 0, chroma],
    [chroma, 0, second],
  ][Math.floor(hue / 60) % 6];

  const channel = (value) =>
    Math.round(Math.min(255, Math.max(0, (value + lightness - chroma / 2) * 255)))
      .toString(16)
      .padStart(2, '0');
  return `#${base.map(channel).join('')}`;
};

/**
 * Satu template per kategori. Ikon digambar pada grid 24x24 lalu diperbesar saat
 * ditempel, sehingga semua kategori punya bobot visual yang sama.
 */
const CATEGORY_TEMPLATES = {
  PENDIDIKAN: {
    label: 'Pendidikan',
    from: '#4338ca',
    to: '#8b5cf6',
    icon: `
      <path d="M2 8.4 L12 3.4 L22 8.4 L12 13.4 Z" />
      <path d="M6.2 10.6 V16.2 C6.2 16.2 8.6 18.4 12 18.4 C15.4 18.4 17.8 16.2 17.8 16.2 V10.6" />
      <path d="M21.4 8.7 V14.6" />`,
  },
  KESEHATAN: {
    label: 'Kesehatan',
    from: '#be123c',
    to: '#fb7185',
    icon: `
      <path d="M12 20.6 C12 20.6 3.2 15.2 3.2 9.4 A4.3 4.3 0 0 1 12 6.8 A4.3 4.3 0 0 1 20.8 9.4 C20.8 15.2 12 20.6 12 20.6 Z" />
      <path d="M6.6 12.2 H9.4 L10.9 9.3 L13.2 14.8 L14.7 12.2 H17.4" />`,
  },
  LINGKUNGAN: {
    label: 'Lingkungan',
    from: '#047857',
    to: '#4ade80',
    icon: `
      <path d="M20.4 3.6 C20.4 3.6 8.2 3.2 5.6 9.9 C3.5 15.3 9 19.2 12.8 18.3 C18.4 17 20.4 9.8 20.4 3.6 Z" />
      <path d="M7.2 20.4 C9.4 15 13.6 11.2 17.8 9" />`,
  },
  BENCANA_ALAM: {
    label: 'Bencana Alam',
    from: '#c2410c',
    to: '#fbbf24',
    icon: `
      <path d="M12 2.8 L19.4 12.2 H4.6 Z" />
      <path d="M12 6.6 V9.2" />
      <path d="M12 10.9 V11" />
      <path d="M2.6 16.4 q2.4 -2.1 4.8 0 t4.8 0 t4.8 0 t4.8 0" />
      <path d="M2.6 20.4 q2.4 -2.1 4.8 0 t4.8 0 t4.8 0 t4.8 0" />`,
  },
  SOSIAL: {
    label: 'Sosial',
    from: '#0369a1',
    to: '#22d3ee',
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
    from: '#6d28d9',
    to: '#e879f9',
    icon: `
      <path d="M2.6 11.2 L12 3.2 L21.4 11.2" />
      <path d="M5.2 9.4 V20.6 H18.8 V9.4" />
      <path d="M12 18 C12 18 8.6 15.7 8.6 13.7 A1.75 1.75 0 0 1 12 12.9 A1.75 1.75 0 0 1 15.4 13.7 C15.4 15.7 12 18 12 18 Z" />`,
  },
  INFRASTRUKTUR: {
    label: 'Infrastruktur',
    from: '#1e3a8a',
    to: '#38bdf8',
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
    from: '#0f766e',
    to: '#5eead4',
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
 * Kartu project 3:2 — rasio yang dipakai ProjectCard di frontend.
 *
 * Judul project sengaja TIDAK ikut digambar. Frontend sudah mencetaknya sebagai
 * teks tepat di bawah gambar (dan sebagai <h1> di halaman detail), jadi menaruhnya
 * di artwork membuat judul tampil dobel, memaksa overlay status jadi hampir buram
 * total agar teksnya tidak tembus, dan bikin gambar basi begitu pemilik project
 * mengubah judulnya selagi pending.
 *
 * Konsekuensinya kategori yang sama akan menghasilkan gambar kembar, maka
 * komposisinya divariasikan dari `id` project: sudut gradien, pergeseran rona di
 * dalam keluarga warna kategori, serta jumlah/posisi/ukuran lingkaran dekoratif.
 * Warna dan ikon tetap menandai kategori.
 */
const projectSvg = ({ id, category }) => {
  const theme = templateFor(category);
  const rand = seededRandom(hashString(`${category}:${id}`));

  const angle = ((20 + rand() * 140) * Math.PI) / 180;
  const [dx, dy] = [Math.cos(angle) / 2, Math.sin(angle) / 2];
  const from = shiftHue(theme.from, -22 + rand() * 44);
  const to = shiftHue(theme.to, -22 + rand() * 44);

  // Ikon tetap di tengah horizontal supaya kategori terbaca konsisten; hanya bobotnya yang bergeser.
  const scale = 12.2 + rand() * 1.8;
  const iconY = 245 + (-18 + rand() * 36);

  const blobs = Array.from({ length: 3 + Math.floor(rand() * 3) }, () => {
    const [cx, cy] = [Math.round(-40 + rand() * 980), Math.round(-40 + rand() * 680)];
    return `<circle cx="${cx}" cy="${cy}" r="${Math.round(80 + rand() * 180)}" opacity="${(0.04 + rand() * 0.07).toFixed(3)}" />`;
  }).join('\n    ');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600" viewBox="0 0 900 600">
  <defs>
    <linearGradient id="bg" x1="${(0.5 - dx).toFixed(3)}" y1="${(0.5 - dy).toFixed(3)}" x2="${(0.5 + dx).toFixed(3)}" y2="${(0.5 + dy).toFixed(3)}">
      <stop offset="0" stop-color="${from}" />
      <stop offset="1" stop-color="${to}" />
    </linearGradient>
  </defs>

  <rect width="900" height="600" fill="url(#bg)" />
  <g fill="#ffffff">
    ${blobs}
  </g>

  <g transform="translate(${(450 - 12 * scale).toFixed(1)} ${(iconY - 12 * scale).toFixed(1)}) scale(${scale.toFixed(2)})"
     fill="none" stroke="#ffffff" stroke-opacity="0.92" stroke-width="1.2" stroke-linecap="round"
     stroke-linejoin="round">${theme.icon}
  </g>

  <!--
    Sengaja tanpa teks sama sekali.

    Gambar dipotong ke 16/9 di kartu dan rasio lain di halaman detail, jadi apa
    pun yang diletakkan dekat tepi atas/bawah pasti terpotong di salah satu
    tempat. Wordmark di kiri atas juga bertabrakan dengan badge kategori yang
    sudah dirender di atasnya oleh UI. Kategori sendiri sudah tersampaikan lewat
    warna, ikon, dan badge di kartu — mencetaknya lagi ke dalam gambar hanya
    mengulang informasi yang sama.
  -->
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

/** Kosongkan gambar seed sebelumnya supaya folder upload tidak menumpuk tiap kali seed diulang. */
export const clearGeneratedImages = async () => {
  const dir = ensureUploadDir();
  const stale = (await fsp.readdir(dir)).filter((name) => GENERATED_NAME.test(name));
  await Promise.all(stale.map((name) => fsp.unlink(path.join(dir, name)).catch(() => {})));
  return stale.length;
};

export const generateProjectImage = ({ id, category }) => renderPng(projectSvg({ id, category }));

export const generateProofImage = ({ amount, donorName, projectTitle, reference, paidAt }) =>
  renderPng(proofSvg({ amount, donorName, projectTitle, reference, paidAt }));

/** Nomor referensi bergaya bank: TRF + tanggal + 6 digit acak. */
export const buildReference = (date) => {
  const tanggal = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
  return `TRF${tanggal}${String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0')}`;
};
