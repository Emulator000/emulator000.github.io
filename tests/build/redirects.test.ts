import { describe, expect, test } from 'vitest';
import { OLD_ADDRESSES, redirectFiles } from '../../src/build/redirects.ts';
import { routes } from '../../src/build/routes.ts';
import { loadSite } from '../../src/build/load.ts';

const content = await loadSite();
const live = new Set(routes(content).map((r) => r.path));

describe('the old site’s addresses', () => {
  test('every old post and the old blog index lead somewhere that exists', () => {
    expect(OLD_ADDRESSES.length).toBeGreaterThanOrEqual(11);
    for (const { from, to } of OLD_ADDRESSES) expect(live.has(to), `${from} -> ${to}`).toBe(true);
  });

  test('the old PDF post goes to its new page', () => {
    expect(OLD_ADDRESSES).toContainEqual({
      from: '/blog/2020/09/29/pdf-manipulation-with-rust-and-considerations',
      to: '/writing/pdf-manipulation-with-rust/',
    });
  });

  test('each is answered with and without .html and a trailing slash, by a page that moves on at once', () => {
    const files = redirectFiles();
    const page = files.get('blog/2020/09/29/pdf-manipulation-with-rust-and-considerations.html')!;
    expect(
      files.has('blog/2020/09/29/pdf-manipulation-with-rust-and-considerations/index.html'),
    ).toBe(true);
    expect(page).toContain(
      '<meta http-equiv="refresh" content="0; url=/writing/pdf-manipulation-with-rust/">',
    );
    expect(page).toContain(
      '<link rel="canonical" href="https://dariocancelliere.it/writing/pdf-manipulation-with-rust/">',
    );
    expect(page).toContain('<meta name="robots" content="noindex">');
    expect(page).toContain(
      "location.replace('/writing/pdf-manipulation-with-rust/' + location.hash)",
    );
  });
});
