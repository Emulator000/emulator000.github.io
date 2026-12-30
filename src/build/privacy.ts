import { existsSync, readFileSync } from 'node:fs';
import { readFile, readdir } from 'node:fs/promises';
import { extname, join, relative } from 'node:path';

export interface Finding {
  file: string;
  /** The term's position in the list, so logs never repeat the term itself. */
  term: string;
  context: string;
}

const TEXT_EXTENSIONS = new Set([
  '.html',
  '.xml',
  '.txt',
  '.json',
  '.js',
  '.mjs',
  '.css',
  '.svg',
  '.md',
  '.webmanifest',
  '.ts',
  '.yml',
  '.yaml',
]);

/** Lowercase, without accents. */
function fold(text: string): string {
  return text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
}

export function normalize(text: string): string {
  return fold(text).replace(/[^a-z0-9]/g, '');
}

/**
 * A script the build compressed. Its names are single letters, so three of them around a bracket make
 * a short term by chance: `[h*ab]),c`. What was written, in a string or a name, has no bracket in it.
 */
const COMPRESSED = /(^|[\\/])assets[\\/][^\\/]+-[\w-]{8}\.js$/;

/** The term's letters in order, with up to three separators between them, standing alone. */
function patternFor(term: string, separator: string): RegExp | null {
  const chars = [...normalize(term)];
  if (chars.length === 0) return null;
  return new RegExp(`(?<![a-z0-9])${chars.join(`${separator}{0,3}`)}(?![a-z0-9])`, 'g');
}

function contextAround(text: string, index: number, length: number): string {
  const before = text.slice(Math.max(0, index - 30), index).replace(/\s+/g, ' ');
  const after = text.slice(index + length, index + length + 30).replace(/\s+/g, ' ');
  return `${before}[…]${after}`;
}

export function scanText(file: string, text: string, terms: string[]): Finding[] {
  const folded = fold(text);
  const variants = [folded, folded.replace(/<[^>]*>/g, '')];
  const separator = COMPRESSED.test(file) ? '[^a-z0-9()[\\]{}]' : '[^a-z0-9]';
  const findings: Finding[] = [];
  terms.forEach((term, i) => {
    const pattern = patternFor(term, separator);
    if (!pattern) return;
    for (const variant of variants) {
      pattern.lastIndex = 0;
      const match = pattern.exec(variant);
      if (match) {
        findings.push({
          file,
          term: `#${i}`,
          context: contextAround(variant, match.index, match[0].length),
        });
        return;
      }
    }
  });
  return findings;
}

async function walk(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(full)));
    else if (entry.isFile()) files.push(full);
  }
  return files;
}

export async function scanDir(dir: string, terms: string[]): Promise<Finding[]> {
  const findings: Finding[] = [];
  for (const full of await walk(dir)) {
    const file = relative(dir, full);
    findings.push(...scanText(file, file, terms).map((f) => ({ ...f, context: 'file name' })));
    if (TEXT_EXTENSIONS.has(extname(full).toLowerCase())) {
      findings.push(...scanText(file, await readFile(full, 'utf8'), terms));
    }
  }
  return findings;
}

export async function scanPath(path: string, terms: string[]): Promise<Finding[]> {
  if (!existsSync(path)) return [];
  const stat = await import('node:fs/promises').then((fs) => fs.stat(path));
  if (stat.isDirectory()) return scanDir(path, terms);
  return scanText(path, await readFile(path, 'utf8'), terms);
}

/** Terms from SITE_FORBIDDEN_TERMS, else from SITE_FORBIDDEN_FILE, else from the local file. */
export function loadTerms(env: NodeJS.ProcessEnv, fallbackFile: string): string[] | null {
  let source: string | undefined = env.SITE_FORBIDDEN_TERMS;
  if (!source) {
    const file = env.SITE_FORBIDDEN_FILE ?? fallbackFile;
    if (existsSync(file)) source = readFileSync(file, 'utf8');
  }
  if (!source) return null;
  const terms = source
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '' && !line.startsWith('#'));
  return terms.length > 0 ? terms : null;
}
