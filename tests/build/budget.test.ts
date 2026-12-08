import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { expect, test } from 'vitest';
import { budget } from '../../scripts/budget.ts';

const DIR = join(import.meta.dirname, '../fixtures/budget');
const gz = (file: string) => gzipSync(readFileSync(join(DIR, file))).length;

test('counts the page, its stylesheets and its preloaded fonts, compressed', () => {
  const parts = budget(DIR, 'index.html');
  expect(parts.map((p) => p.path).sort()).toEqual([
    '/assets/site.css',
    '/fonts/a.woff2',
    'index.html',
  ]);
  const total = parts.reduce((n, p) => n + p.bytes, 0);
  expect(total).toBe(
    gz('index.html') + gz('assets/site.css') + readFileSync(join(DIR, 'fonts/a.woff2')).length,
  );
});
