import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { loadContent } from '../../src/build/content.ts';
import { routes } from '../../src/build/routes.ts';
import { strings } from '../../src/content/strings.ts';

const FIXTURE = join(import.meta.dirname, '../fixtures/content');

describe('routes', async () => {
  const content = await loadContent(FIXTURE, { projects: [], roles: [], stack: [], strings });
  const list = routes(content);
  const paths = new Set(list.map((r) => r.path));

  test('covers both languages', () => {
    for (const p of [
      '/',
      '/it/',
      '/projects/',
      '/it/progetti/',
      '/writing/',
      '/it/scritti/',
      '/404.html',
      '/system/',
    ]) {
      expect(paths).toContain(p);
    }
    expect(paths).toContain('/writing/cache-structs/');
    expect(paths).toContain('/it/scritti/monolite/');
  });

  test('every alternate is a real route', () => {
    for (const route of list) expect(paths, route.path).toContain(route.meta.alternate);
  });

  test('a translated post points at its twin', () => {
    const it = list.find((r) => r.path === '/it/scritti/monolite/');
    expect(it?.meta.alternate).toBe('/writing/cache-structs/');
  });

  test('the system page is not indexed', () => {
    expect(list.find((r) => r.path === '/system/')?.meta.noindex).toBe(true);
  });
});
