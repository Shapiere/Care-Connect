import fsp from 'node:fs/promises';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { generateProjectImage } from '../prisma/seed-images.js';
import { resolveStoredFile } from '../src/services/fileStorage.js';

const SEEDED_IDS = [
  'a1000000-0000-4000-8000-000000000001',
  'a1000000-0000-4000-8000-000000000002',
  'a1000000-0000-4000-8000-000000000003',
  'a1000000-0000-4000-8000-000000000004',
  'a1000000-0000-4000-8000-000000000005',
  'a1000000-0000-4000-8000-000000000006',
  'a1000000-0000-4000-8000-000000000007',
  'a1000000-0000-4000-8000-000000000008',
];

describe('seed-images generateProjectImage', () => {
  it('me-reencode aset foto dokumenter lokal ke <uuid>.png 900x600 untuk semua 8 project bawaan', async () => {
    for (const id of SEEDED_IDS) {
      const filename = await generateProjectImage({ id, category: 'SOSIAL' });
      expect(filename).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.png$/);

      const storedPath = resolveStoredFile(filename);
      expect(storedPath).toBeTruthy();

      const meta = await sharp(await fsp.readFile(storedPath)).metadata();
      expect(meta).toMatchObject({ format: 'png', width: 900, height: 600 });
    }
  });

  it('fallback ke template SVG Atlas Aksi Nusantara saat aset foto tidak tersedia', async () => {
    const filename = await generateProjectImage({
      id: '99999999-0000-4000-8000-000000000099',
      category: 'BENCANA_ALAM',
    });

    expect(filename).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.png$/);
    const storedPath = resolveStoredFile(filename);
    expect(storedPath).toBeTruthy();

    const meta = await sharp(await fsp.readFile(storedPath)).metadata();
    expect(meta).toMatchObject({ format: 'png', width: 900, height: 600 });
  });
});
