import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, test } from 'vitest';
import { ContentError, loadContent } from '../../src/build/content.ts';
import { parseMarkdown } from '../../src/build/markdown.ts';

const FIXTURE = join(import.meta.dirname, '../fixtures/content');
const DATA = { projects: [], roles: [], stack: [], strings: { en: {}, it: {} } };
const temps: string[] = [];

function copyFixture(): string {
  const dir = mkdtempSync(join(tmpdir(), 'content-'));
  temps.push(dir);
  cpSync(FIXTURE, dir, { recursive: true });
  return dir;
}

afterEach(() => {
  for (const dir of temps.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe('parseMarkdown', () => {
  test('reads front matter and gives headings ids', () => {
    const { data, html } = parseMarkdown('---\ntitle: Hi\n---\n## Hello world\n');
    expect(data).toEqual({ title: 'Hi' });
    expect(html).toContain('<h2 id="hello-world">Hello world</h2>');
  });

  test('marks external links noopener and leaves internal ones alone', () => {
    const { html } = parseMarkdown('[a](https://example.com) [b](/writing/)');
    expect(html).toContain('<a href="https://example.com" rel="noopener">a</a>');
    expect(html).toContain('<a href="/writing/">b</a>');
  });
});

describe('loadContent', () => {
  test('loads chapters in era order for both languages', async () => {
    const content = await loadContent(FIXTURE, DATA);
    expect(content.chapters.filter((c) => c.lang === 'en').map((c) => c.era)).toEqual([
      '2005',
      '2010',
    ]);
    expect(content.chapters.filter((c) => c.lang === 'it').map((c) => c.title)).toEqual([
      'Il nome',
      'Le agenzie',
    ]);
  });

  test('loads the introduction in both languages', async () => {
    const content = await loadContent(FIXTURE, DATA);
    expect(content.overview?.en.title).toBe('In short');
    expect(content.overview?.it.html).toContain('<p>Ho iniziato a quindici anni.</p>');
  });

  test('an introduction in one language only is an error', async () => {
    const dir = copyFixture();
    rmSync(join(dir, 'it', 'overview.md'));
    await expect(loadContent(dir, DATA)).rejects.toThrow(/overview/);
  });

  test('derives post slugs from file names and normalises dates', async () => {
    const content = await loadContent(FIXTURE, DATA);
    const post = content.posts.find((p) => p.lang === 'en');
    expect(post?.slug).toBe('cache-structs');
    expect(post?.date).toBe('2020-09-28');
    expect(post?.kind).toBe('post');
  });

  test('a chapter missing its title names the file', async () => {
    const dir = copyFixture();
    writeFileSync(
      join(dir, 'en/story/1-2005.md'),
      "---\nera: '2005'\nyears: x\nplace: y\n---\nx\n",
    );
    await expect(loadContent(dir, DATA)).rejects.toThrow(/1-2005\.md.*title/);
  });

  test('languages must tell the same eras', async () => {
    const dir = copyFixture();
    rmSync(join(dir, 'it/story/2-2010.md'));
    await expect(loadContent(dir, DATA)).rejects.toThrow(ContentError);
    await expect(loadContent(dir, DATA)).rejects.toThrow(/2010/);
  });

  test('an unknown era is refused', async () => {
    const dir = copyFixture();
    writeFileSync(
      join(dir, 'en/story/3-1999.md'),
      "---\nera: '1999'\ntitle: t\nyears: x\nplace: y\n---\nx\n",
    );
    await expect(loadContent(dir, DATA)).rejects.toThrow(/1999/);
  });

  test('translationOf must point at a post in the other language', async () => {
    const dir = copyFixture();
    writeFileSync(
      join(dir, 'it/writing/2022-09-22-monolite.md'),
      '---\ntitle: t\ndate: 2022-09-22\ndescription: d\ntranslationOf: missing\n---\nx\n',
    );
    await expect(loadContent(dir, DATA)).rejects.toThrow(/missing/);
  });
});
