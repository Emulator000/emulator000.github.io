import { readdir, readFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import {
  ERA_IDS,
  LANGS,
  type Chapter,
  type Content,
  type EraId,
  type Lang,
  type Overview,
  type Post,
  type SiteData,
} from '../content/types.ts';
import { parseMarkdown } from './markdown.ts';

export class ContentError extends Error {
  override name = 'ContentError';
}

async function markdownFiles(dir: string): Promise<string[]> {
  try {
    const names = await readdir(dir);
    return names
      .filter((n) => n.endsWith('.md'))
      .sort()
      .map((n) => join(dir, n));
  } catch {
    return [];
  }
}

function asString(file: string, data: Record<string, unknown>, field: string): string {
  const value = data[field];
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === 'number') return String(value);
  if (typeof value !== 'string' || value.trim() === '') {
    throw new ContentError(`${file}: front matter is missing "${field}"`);
  }
  return value;
}

async function loadChapters(root: string, lang: Lang): Promise<Chapter[]> {
  const chapters: Chapter[] = [];
  for (const file of await markdownFiles(join(root, lang, 'story'))) {
    const { data, html } = parseMarkdown(await readFile(file, 'utf8'));
    const era = asString(file, data, 'era');
    if (!ERA_IDS.includes(era as EraId)) throw new ContentError(`${file}: unknown era "${era}"`);
    chapters.push({
      lang,
      era: era as EraId,
      title: asString(file, data, 'title'),
      years: asString(file, data, 'years'),
      place: asString(file, data, 'place'),
      html,
    });
  }
  return chapters.sort((a, b) => ERA_IDS.indexOf(a.era) - ERA_IDS.indexOf(b.era));
}

async function loadPosts(root: string, lang: Lang): Promise<Post[]> {
  const posts: Post[] = [];
  for (const file of await markdownFiles(join(root, lang, 'writing'))) {
    const { data, html } = parseMarkdown(await readFile(file, 'utf8'));
    const slug =
      typeof data.slug === 'string'
        ? data.slug
        : basename(file, '.md').replace(/^\d{4}-\d{2}-\d{2}-/, '');
    const post: Post = {
      lang,
      slug,
      title: asString(file, data, 'title'),
      date: asString(file, data, 'date'),
      description: asString(file, data, 'description'),
      kind: data.kind === 'note' ? 'note' : 'post',
      html,
    };
    if (typeof data.translationOf === 'string') post.translationOf = data.translationOf;
    posts.push(post);
  }
  return posts.sort((a, b) => b.date.localeCompare(a.date));
}

async function loadPiece(root: string, lang: Lang, name: string): Promise<Overview | null> {
  const file = join(root, lang, `${name}.md`);
  let text: string;
  try {
    text = await readFile(file, 'utf8');
  } catch {
    return null;
  }
  const { data, html } = parseMarkdown(text);
  return { title: asString(file, data, 'title'), html };
}

/** Reads every chapter and post under `root`, checks the two languages agree, and adds the data. */
export async function loadContent(root: string, data: SiteData): Promise<Content> {
  const chapters: Chapter[] = [];
  const posts: Post[] = [];
  for (const lang of LANGS) {
    chapters.push(...(await loadChapters(root, lang)));
    posts.push(...(await loadPosts(root, lang)));
  }

  const erasOf = (lang: Lang) => new Set(chapters.filter((c) => c.lang === lang).map((c) => c.era));
  const en = erasOf('en');
  const it = erasOf('it');
  for (const era of ERA_IDS) {
    if (en.has(era) !== it.has(era)) {
      throw new ContentError(`story era ${era} exists in ${en.has(era) ? 'en' : 'it'} only`);
    }
  }

  for (const post of posts) {
    if (post.translationOf === undefined) continue;
    const other = posts.some((p) => p.lang !== post.lang && p.slug === post.translationOf);
    if (!other) {
      throw new ContentError(
        `${post.lang}/writing/${post.slug}: translationOf "${post.translationOf}" has no post in the other language`,
      );
    }
  }

  const content: Content = { chapters, posts, ...data };
  for (const name of ['overview', 'now', 'music'] as const) {
    const en0 = await loadPiece(root, 'en', name);
    const it0 = await loadPiece(root, 'it', name);
    if (!en0 !== !it0) throw new ContentError(`${name}.md exists in ${en0 ? 'en' : 'it'} only`);
    if (en0 && it0) content[name] = { en: en0, it: it0 };
  }
  return content;
}
