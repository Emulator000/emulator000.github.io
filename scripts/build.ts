import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { build } from 'vite';
import type { Assets } from '../src/build/head.ts';
import { ROOT, loadSite } from '../src/build/load.ts';
import { llmsFull, llmsTxt, robots, rss, sitemap } from '../src/build/feeds.ts';
import { routes } from '../src/build/routes.ts';
import { runPrivacyScan } from './privacy.ts';
import { NAMES } from '../src/build/drawn.ts';
import { redirectFiles } from '../src/build/redirects.ts';

const DIST = join(ROOT, 'dist');

interface ManifestEntry {
  file: string;
  css?: string[];
}

async function readAssets(): Promise<Assets> {
  const manifest = JSON.parse(await readFile(join(DIST, '.vite/manifest.json'), 'utf8')) as Record<
    string,
    ManifestEntry
  >;
  const main = manifest['src/client/main.ts'];
  const site = manifest['src/styles/site.css'];
  if (!main || !site) throw new Error('vite manifest is missing the main script or the stylesheet');
  return {
    entry: `/${main.file}`,
    css: [`/${site.file}`, ...(main.css ?? []).map((c) => `/${c}`)],
  };
}

function fileFor(path: string): string {
  return path.endsWith('.html') ? join(DIST, path) : join(DIST, path, 'index.html');
}

export async function buildSite(): Promise<void> {
  await build({ root: ROOT, logLevel: 'warn' });
  const assets = await readAssets();
  const content = await loadSite();
  const list = routes(content);
  for (const route of list) {
    const file = fileFor(route.path);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, route.render(content, assets));
  }
  const extras: Record<string, string> = {
    'feed.xml': rss(content.posts, 'en'),
    'it/feed.xml': rss(content.posts, 'it'),
    'sitemap.xml': sitemap(list),
    'robots.txt': robots(),
    'llms.txt': llmsTxt(content),
    'llms-full.txt': llmsFull(content),
    [NAMES.path.slice(1)]: NAMES.body,
  };
  // The old site's addresses: a page at each that moves on, and its feed at its old address.
  extras['blog/atom.xml'] = rss(content.posts, 'en');
  for (const [name, text] of redirectFiles()) extras[name] = text;
  for (const [name, text] of Object.entries(extras)) {
    await mkdir(dirname(join(DIST, name)), { recursive: true });
    await writeFile(join(DIST, name), text);
  }
  console.log(
    `built ${list.length} pages and ${Object.keys(extras).length} other files into dist/`,
  );
  if (!(await runPrivacyScan(['dist'])))
    throw new Error('the privacy scan found forbidden terms in dist/');
}

await buildSite();
