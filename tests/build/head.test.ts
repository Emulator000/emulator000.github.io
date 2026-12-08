import { describe, expect, test } from 'vitest';
import { head, type PageMeta } from '../../src/build/head.ts';

const ASSETS = { css: ['/assets/site.css'], entry: '/assets/main.js' };
const IT_HOME: PageMeta = {
  lang: 'it',
  path: '/it/',
  alternate: '/',
  title: 'Dario Cancelliere',
  description: 'Descrizione',
  ogImage: '/images/og/it.png',
  kind: 'home',
};

function jsonLd(markup: string): Record<string, unknown> {
  const match = /<script type="application\/ld\+json">(.*?)<\/script>/s.exec(markup);
  if (!match?.[1]) throw new Error('no JSON-LD');
  return JSON.parse(match[1]) as Record<string, unknown>;
}

describe('head', () => {
  test('links both languages and an English x-default', () => {
    const out = head(IT_HOME, ASSETS).value;
    expect(out).toContain(
      '<link rel="alternate" hreflang="en" href="https://dariocancelliere.it/">',
    );
    expect(out).toContain(
      '<link rel="alternate" hreflang="it" href="https://dariocancelliere.it/it/">',
    );
    expect(out).toContain(
      '<link rel="alternate" hreflang="x-default" href="https://dariocancelliere.it/">',
    );
    expect(out).toContain('<link rel="canonical" href="https://dariocancelliere.it/it/">');
  });

  test('the home page says who he is with GitHub and LinkedIn only', () => {
    const data = jsonLd(head(IT_HOME, ASSETS).value);
    expect(data['@type']).toBe('Person');
    expect(data.sameAs).toEqual([
      'https://github.com/Emulator000',
      'https://www.linkedin.com/in/dario-cancelliere-5a388543/',
    ]);
    expect(data.worksFor).toEqual({
      '@type': 'Organization',
      name: 'Numen',
      url: 'https://numen.it',
    });
  });

  test('the home page describes him in its own words', () => {
    const data = jsonLd(head(IT_HOME, ASSETS).value);
    expect(data.description).toBe('Descrizione');
  });

  test('an article says what it is, when it came out and who wrote it', () => {
    const out = head(
      {
        ...IT_HOME,
        kind: 'post',
        path: '/it/scritti/un-articolo/',
        title: 'Un articolo – Dario Cancelliere',
        ogImage: '/images/og/un-articolo.png',
        article: { headline: 'Un articolo', published: '2026-12-08' },
      },
      ASSETS,
    ).value;
    expect(out).toContain('<meta property="article:published_time" content="2026-12-08">');
    const data = jsonLd(out);
    expect(data).toMatchObject({
      '@type': 'BlogPosting',
      headline: 'Un articolo',
      description: 'Descrizione',
      datePublished: '2026-12-08',
      inLanguage: 'it',
      url: 'https://dariocancelliere.it/it/scritti/un-articolo/',
      image: 'https://dariocancelliere.it/images/og/un-articolo.png',
      author: { '@type': 'Person', name: 'Dario Cancelliere', url: 'https://dariocancelliere.it/' },
    });
  });

  test('other pages carry no person data', () => {
    expect(head({ ...IT_HOME, kind: 'page', path: '/it/progetti/' }, ASSETS).value).not.toContain(
      'ld+json',
    );
  });

  test('noindex appears only when asked for', () => {
    expect(head(IT_HOME, ASSETS).value).not.toContain('noindex');
    expect(head({ ...IT_HOME, noindex: true }, ASSETS).value).toContain(
      '<meta name="robots" content="noindex">',
    );
  });

  test('uses absolute social images and the day colour for the browser bar', () => {
    const out = head(IT_HOME, ASSETS).value;
    expect(out).toContain(
      '<meta property="og:image" content="https://dariocancelliere.it/images/og/it.png">',
    );
    // Day for everyone: the browser bar never follows the system into dark.
    expect(out).toContain('<meta name="theme-color" content="#F6F5F2">');
    expect(out).not.toContain('prefers-color-scheme');
  });
  test('the boot script marks the page as scripted before the first paint', () => {
    const out = head(IT_HOME, ASSETS).value;
    expect(out).toContain("classList.add('js')");
  });
  test('the boot script decides before the first paint whether the room will run', () => {
    const out = head(IT_HOME, ASSETS).value;
    for (const check of [
      "classList.add('room')",
      'prefers-reduced-motion',
      'WebGL2RenderingContext',
      "'gpu' in navigator",
      'saveData',
    ])
      expect(out, check).toContain(check);
  });
  test('the favicon is the DC monogram, drawn, with fallbacks for every browser', async () => {
    const { readFileSync, existsSync } = await import('node:fs');
    const out = head(IT_HOME, ASSETS).value;
    expect(out).toContain('<link rel="icon" href="/favicon.svg" type="image/svg+xml">');
    expect(out).toContain(
      '<link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png">',
    );
    expect(out).toContain('<link rel="apple-touch-icon" href="/apple-touch-icon.png">');
    const svg = readFileSync('public/favicon.svg', 'utf8');
    expect(svg).not.toContain('<text');
    expect(svg.match(/<path /g)?.length).toBe(2);
    for (const f of ['public/favicon-32.png', 'public/apple-touch-icon.png'])
      expect(existsSync(f), f).toBe(true);
  });
});
