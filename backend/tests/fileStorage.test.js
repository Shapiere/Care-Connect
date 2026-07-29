import fsp from 'node:fs/promises';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { detectImageType, resolveStoredFile, saveUploadedImage } from '../src/services/fileStorage.js';
import { CORRUPT_PNG_BYTES, HTML_BYTES, PNG_BYTES } from './helpers/fixtures.js';

/**
 * Kerentanan yang ditutup di sini: stored XSS lewat upload.
 *
 * Implementasi lama menentukan ekstensi file dari `file.originalname` dan hanya
 * memeriksa `file.mimetype` — keduanya dikendalikan penyerang. Mengunggah
 * `evil.html` dengan header Content-Type: image/png akan menyimpan file .html
 * di folder yang dilayani express.static, lalu browser mengeksekusinya sebagai
 * HTML dari origin yang sama dan bisa membaca token di localStorage.
 */

describe('detectImageType', () => {
  it('mengenali PNG asli dari magic bytes', () => {
    expect(detectImageType(PNG_BYTES)).toMatchObject({ ext: 'png', mime: 'image/png' });
  });

  it('menolak payload HTML meskipun diklaim sebagai image/png', () => {
    expect(detectImageType(HTML_BYTES)).toBeNull();
  });

  it('menolak buffer kosong dan input non-buffer', () => {
    expect(detectImageType(Buffer.alloc(0))).toBeNull();
    expect(detectImageType('bukan buffer')).toBeNull();
  });
});

describe('saveUploadedImage', () => {
  it('menentukan ekstensi dari isi file, bukan dari nama file kiriman client', async () => {
    const saved = await saveUploadedImage({
      buffer: PNG_BYTES,
      originalname: 'evil.html',
      mimetype: 'image/png',
    });

    expect(saved.filename.endsWith('.png')).toBe(true);
    expect(saved.filename).not.toContain('evil');
    expect(saved.filename).not.toContain('.html');
    // Nama file digenerate sendiri (UUID v4), tidak mengandung input user sama sekali.
    expect(saved.filename).toMatch(/^[0-9a-f-]{36}\.png$/);
  });

  it('menolak file yang isinya bukan gambar dengan 400', async () => {
    await expect(
      saveUploadedImage({ buffer: HTML_BYTES, originalname: 'x.png', mimetype: 'image/png' }),
    ).rejects.toMatchObject({ status: 400 });
  });

  it('menolak file bertanda tangan PNG yang isinya tidak bisa didecode', async () => {
    await expect(
      saveUploadedImage({ buffer: CORRUPT_PNG_BYTES, originalname: 'rusak.png', mimetype: 'image/png' }),
    ).rejects.toMatchObject({ status: 400 });
  });
});

/**
 * Isi file selalu ditulis ulang dari hasil decode.
 *
 * Tanpa itu, byte kiriman client tersimpan apa adanya: koordinat GPS di EXIF ikut
 * terbawa ke bukti transfer yang bisa dibuka admin, dan payload yang dijejalkan
 * di belakang gambar tetap utuh di disk.
 */
describe('re-encode saat menyimpan', () => {
  const readSaved = async (buffer, mimetype) => {
    const saved = await saveUploadedImage({ buffer, originalname: 'foto.jpg', mimetype });
    return { saved, bytes: await fsp.readFile(resolveStoredFile(saved.filename)) };
  };

  it('membuang metadata EXIF termasuk koordinat GPS', async () => {
    const withGps = await sharp({ create: { width: 8, height: 8, channels: 3, background: '#3366cc' } })
      .jpeg()
      .withExif({ IFD0: { Copyright: 'Donatur' }, IFD3: { GPSLatitudeRef: 'S', GPSLongitudeRef: 'E' } })
      .toBuffer();
    expect((await sharp(withGps).metadata()).exif).toBeInstanceOf(Buffer);

    const { bytes } = await readSaved(withGps, 'image/jpeg');

    expect((await sharp(bytes).metadata()).exif).toBeUndefined();
    expect(bytes.includes(Buffer.from('GPS'))).toBe(false);
  });

  it('membuang muatan yang ditumpangkan di belakang gambar', async () => {
    const payload = Buffer.from('<script>alert(document.cookie)</script>');
    const polyglot = Buffer.concat([PNG_BYTES, payload]);

    const { saved, bytes } = await readSaved(polyglot, 'image/png');

    expect(saved.filename.endsWith('.png')).toBe(true);
    expect(bytes.includes(payload)).toBe(false);
    // Gambarnya sendiri tetap utuh dan bisa dibaca kembali.
    expect(await sharp(bytes).metadata()).toMatchObject({ format: 'png', width: 1, height: 1 });
  });
});

describe('resolveStoredFile', () => {
  it('menerima nama file hasil generate sendiri', async () => {
    const saved = await saveUploadedImage({ buffer: PNG_BYTES, originalname: 'a.png', mimetype: 'image/png' });
    expect(resolveStoredFile(saved.filename)).toEqual(expect.stringContaining(saved.filename));
  });

  it.each([
    ['../../.env', 'path traversal relatif'],
    ['..%2f..%2f.env', 'traversal ter-encode'],
    ['/etc/passwd', 'absolute path'],
    ['C:\\Windows\\win.ini', 'absolute path Windows'],
    ['file.png\u0000.txt', 'null byte injection'],
    ['charity1.jpg', 'nama file di luar pola UUID'],
  ])('menolak %s (%s)', (filename) => {
    expect(resolveStoredFile(filename)).toBeNull();
  });
});
