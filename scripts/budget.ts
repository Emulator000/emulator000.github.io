import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

/** What the first paint costs: the page, its stylesheets and its preloaded fonts, as sent. */
export function budget(dist: string, page: string): { path: string; bytes: number }[] {
  const htmlText = readFileSync(join(dist, page), 'utf8');
  const parts = [{ path: page, bytes: gzipSync(htmlText).length }];
  for (const [, href] of htmlText.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)) {
    parts.push({ path: href!, bytes: gzipSync(readFileSync(join(dist, href!))).length });
  }
  for (const [, href] of htmlText.matchAll(/<link rel="preload" href="([^"]+)" as="font"/g)) {
    // Fonts are woff2, already compressed: counted as they are.
    parts.push({ path: href!, bytes: readFileSync(join(dist, href!)).length });
  }
  return parts;
}

const LIMIT = 102_400;

if (import.meta.url === `file://${process.argv[1]}`) {
  let ok = true;
  for (const page of ['index.html', 'it/index.html']) {
    const parts = budget('dist', page);
    const total = parts.reduce((n, p) => n + p.bytes, 0);
    console.log(
      `${page}: ${(total / 1024).toFixed(1)} KB (${parts.map((p) => `${p.path} ${(p.bytes / 1024).toFixed(1)}`).join(', ')})`,
    );
    if (total > LIMIT) ok = false;
  }
  if (!ok) console.error(`budget: over ${LIMIT / 1024} KB`);
  process.exit(ok ? 0 : 1);
}
