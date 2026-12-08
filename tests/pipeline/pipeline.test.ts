import { cpSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, test } from 'vitest';
import { loadContent } from '../../src/build/content.ts';
import { strings } from '../../src/content/strings.ts';
import { fetchActivity } from '../../scripts/pipeline/activity.ts';
import { fetchPublicPost } from '../../scripts/pipeline/linkedin.ts';
import { type Draft, runPipeline } from '../../scripts/pipeline/main.ts';
import { writeDrafts } from '../../scripts/pipeline/write.ts';

const FIX = join(import.meta.dirname, '../fixtures/pipeline');
const json = (file: string) => JSON.parse(readFileSync(join(FIX, file), 'utf8')) as unknown;
const temps: string[] = [];
afterEach(() => {
  for (const d of temps.splice(0)) rmSync(d, { recursive: true, force: true });
});

const fakeFetch = (async (url: string | URL) => {
  const u = String(url);
  const body = u.includes('/releases')
    ? u.includes('/old/')
      ? json('releases.json')
      : []
    : u.includes('/users/')
      ? json('repos-user.json')
      : [];
  return new Response(JSON.stringify(body), { status: 200 });
}) as typeof fetch;

const DRAFT: Draft = {
  slug: 'car-droid',
  en: {
    title: 'Car Droid is out',
    description: 'A launcher for the car.',
    body: 'It works with Android Auto.',
  },
  it: {
    title: 'È uscito Car Droid',
    description: 'Un launcher per l’auto.',
    body: 'Funziona con Android Auto.',
  },
};

describe('activity', () => {
  test('keeps new public repos and new releases, skips forks, private repos and old news', async () => {
    const items = await fetchActivity(new Date('2026-12-01T00:00:00Z'), {
      owners: [{ kind: 'users', name: 'Emulator000' }],
      fetchImpl: fakeFetch,
      seen: new Set(),
    });
    expect(items.map((i) => i.id).sort()).toEqual(['release:77', 'repo:1']);
  });

  test('skips what was already drafted', async () => {
    const items = await fetchActivity(new Date('2026-12-01T00:00:00Z'), {
      owners: [{ kind: 'users', name: 'Emulator000' }],
      fetchImpl: fakeFetch,
      seen: new Set(['repo:1']),
    });
    expect(items.map((i) => i.id)).toEqual(['release:77']);
  });
});

describe('linkedin', () => {
  test('accepts only public LinkedIn post addresses', async () => {
    await expect(fetchPublicPost('https://evil.example/posts/x', fakeFetch)).rejects.toThrow(
      /LinkedIn/,
    );
    await expect(fetchPublicPost('https://www.linkedin.com/in/someone', fakeFetch)).rejects.toThrow(
      /post/,
    );
  });

  test('reads the text of a public post', async () => {
    const page =
      '<html><head><meta property="og:description" content="Shipped the new engine release today."><meta property="article:published_time" content="2026-12-06T09:00:00Z"></head></html>';
    const post = await fetchPublicPost(
      'https://www.linkedin.com/posts/someone_activity-1',
      (async () => new Response(page)) as typeof fetch,
    );
    expect(post.text).toBe('Shipped the new engine release today.');
    expect(post.date).toBe('2026-12-06');
  });
});

describe('writing drafts', () => {
  test('writes files the site can load, the Italian one tied to the English', async () => {
    const root = mkdtempSync(join(tmpdir(), 'drafts-'));
    temps.push(root);
    cpSync(join(import.meta.dirname, '../fixtures/content'), root, { recursive: true });
    const files = writeDrafts([DRAFT], root, '2026-12-07');
    expect(files).toHaveLength(2);
    const content = await loadContent(root, { projects: [], roles: [], stack: [], strings });
    const it = content.posts.find((p) => p.lang === 'it' && p.slug === 'car-droid');
    expect(it?.translationOf).toBe('car-droid');
    expect(it?.kind).toBe('note');
  });
});

describe('runPipeline', () => {
  test('a draft with a forbidden term stops everything before any git command', async () => {
    const calls: string[] = [];
    const result = await runPipeline({
      items: [
        {
          id: 'repo:1',
          kind: 'repo',
          repo: 'x/y',
          url: 'https://x',
          title: 't',
          body: 'b',
          date: '2026-12-07',
        },
      ],
      draft: async () => ({ ...DRAFT, en: { ...DRAFT.en, body: 'made with zebrafish' } }),
      terms: ['zebrafish'],
      root: '/nonexistent',
      date: '2026-12-07',
      exec: (cmd) => {
        calls.push(cmd);
        return '';
      },
    });
    expect(result.ok).toBe(false);
    expect(calls).toEqual([]);
  });
});
