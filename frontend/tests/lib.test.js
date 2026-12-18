import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { categoryLabel, categoryStyle } from '../src/lib/categories.js';
import { progressPercent, remainingAmount } from '../src/lib/format.js';
import { getProjectRegion, groupProjectsByRegion } from '../src/lib/regions.js';
import { safeInternalRedirect } from '../src/lib/routing.js';

describe('safeInternalRedirect', () => {
  it('keeps valid paths inside the application', () => {
    const paths = ['/', '/projects?category=SOSIAL', '/relawan#form'];
    for (const path of paths) assert.equal(safeInternalRedirect(path), path);
  });

  it('rejects external, protocol-relative, and backslash redirects', () => {
    const unsafe = [
      null,
      undefined,
      '',
      'projects',
      '//evil.example',
      'https://evil.example',
      '\\evil.example',
      '/projects\\evil.example',
    ];
    for (const value of unsafe) assert.equal(safeInternalRedirect(value), '/');
  });

  it('supports an explicit fallback', () => {
    assert.equal(safeInternalRedirect('https://evil.example', '/login'), '/login');
  });
});

describe('progressPercent', () => {
  it('clamps invalid display ranges between zero and one hundred', () => {
    assert.equal(progressPercent(50, 0), 0);
    assert.equal(progressPercent(-50, 100), 0);
    assert.equal(progressPercent(250, 100), 100);
  });

  it('calculates percentages from API number strings', () => {
    assert.equal(progressPercent('25000', '100000'), 25);
    assert.equal(progressPercent(2, 3), 67);
  });
});

describe('category helpers', () => {
  it('returns display labels with a safe fallback', () => {
    assert.equal(categoryLabel('PENDIDIKAN'), 'Pendidikan');
    assert.equal(categoryLabel('UNKNOWN'), 'Lainnya');
  });

  it('uses the fallback visual style for unknown categories', () => {
    assert.deepEqual(categoryStyle('UNKNOWN'), categoryStyle('LAINNYA'));
  });
});

describe('remainingAmount', () => {
  it('returns remaining amount clamped at zero', () => {
    assert.equal(remainingAmount(25_000, 100_000), 75_000);
    assert.equal(remainingAmount(150_000, 100_000), 0);
    assert.equal(remainingAmount('0', '50000'), 50_000);
  });
});

describe('region helpers', () => {
  it('maps seeded projects and keyword matches to Indonesian regions', () => {
    assert.equal(getProjectRegion({ id: 'a1000000-0000-4000-8000-000000000001' }).key, 'jawa_barat');
    assert.equal(getProjectRegion({ id: 'a1000000-0000-4000-8000-000000000004' }).key, 'sumatera_barat');
    assert.equal(getProjectRegion({ title: 'Sumur Air Bersih Flores NTT', description: '' }).key, 'ntt');
    assert.equal(getProjectRegion({ title: 'Bantuan Sosial Umum', description: 'Untuk warga' }).key, 'nasional');
  });

  it('groups projects by region with aggregated totals', () => {
    const groups = groupProjectsByRegion([
      { id: 'a1000000-0000-4000-8000-000000000001', current_donation: 1000, target_donation: 5000 },
      { id: 'a1000000-0000-4000-8000-000000000006', current_donation: 2000, target_donation: 4000 },
    ]);
    assert.equal(groups.length, 2);
    assert.equal(groups[0].region.key, 'jawa_barat');
    assert.equal(groups[0].collected, 1000);
  });
});
