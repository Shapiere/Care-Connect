import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { categoryLabel, categoryStyle } from '../src/lib/categories.js';
import { progressPercent } from '../src/lib/format.js';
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
