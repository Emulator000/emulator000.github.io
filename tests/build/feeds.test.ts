import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { loadContent } from '../../src/build/content.ts';
import { llmsFull, llmsTxt, robots, rss, sitemap } from '../../src/build/feeds.ts';
import { routes } from '../../src/build/routes.ts';
import { strings } from '../../src/content/strings.ts';
import type { Project } from '../../src/content/types.ts';

const FIXTURE = join(import.meta.dirname, '../fixtures/content');
const project = (slug: string, name: string, status: Project['status'], url: string): Project => ({
  slug,
  name,
  status,
  url,
  years: '2026',
  stack: [],
  summary: { en: `${name} summary`, it: `${name} riassunto` },
});
const PROJECTS = [
  project('driftengine', 'DriftEngine', 'now', 'https://driftengine.dev'),
  project('numen', 'Numen', 'featured', 'https://numen.it'),
  project('cwd', 'CWD', 'earlier', ''),
];

describe('feeds', async () => {
  const content = await loadContent(FIXTURE, { projects: PROJECTS, roles: [], stack: [], strings });
  content.posts.push({ ...content.posts[0]!, slug: 'older', date: '2019-05-29', title: 'Older' });

  test('rss lists posts newest first with absolute links', () => {
    const xml = rss(content.posts, 'en');
    expect(xml.indexOf('cache-structs')).toBeLessThan(xml.indexOf('older'));
    expect(xml).toContain('<link>https://www.dariocancelliere.it/writing/cache-structs/</link>');
    expect(xml).not.toContain('monolite');
  });

  test('the sitemap leaves out pages that are not indexed', () => {
    const xml = sitemap(routes(content));
    expect(xml).toContain('<loc>https://www.dariocancelliere.it/it/</loc>');
    expect(xml).not.toContain('/system/');
    expect(xml).not.toContain('404');
  });

  test('robots points at the sitemap', () => {
    expect(robots()).toContain('Sitemap: https://www.dariocancelliere.it/sitemap.xml');
  });

  test('llms.txt starts with the name and puts Numen first', () => {
    const txt = llmsTxt(content);
    expect(txt.startsWith('# Dario Cancelliere\n')).toBe(true);
    expect(txt.indexOf('Numen')).toBeLessThan(txt.indexOf('DriftEngine'));
    expect(txt).toContain('https://www.dariocancelliere.it/llms-full.txt');
  });

  test('llms-full.txt is plain text', () => {
    const txt = llmsFull(content);
    expect(txt).toContain('First chapter.');
    expect(txt).not.toMatch(/<[a-z][^>]*>/i);
  });
});
