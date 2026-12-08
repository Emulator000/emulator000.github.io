import { join, resolve } from 'node:path';
import { ROOT } from '../src/build/load.ts';
import { loadTerms, scanPath } from '../src/build/privacy.ts';

/** Everything that can reach the public repository or the published site. */
export const PUBLIC_PATHS = [
  'dist',
  'content',
  'src',
  'public',
  'scripts',
  'tests',
  'e2e',
  '.github',
  'README.md',
  'AGENTS.md',
  'package.json',
  'index.html',
];

export async function runPrivacyScan(paths: string[]): Promise<boolean> {
  const terms = loadTerms(process.env, join(ROOT, '.local/forbidden.txt'));
  if (terms === null) {
    if (process.env.CI) {
      console.error('privacy: no forbidden terms configured (SITE_FORBIDDEN_TERMS)');
      return false;
    }
    console.warn('privacy: no forbidden terms configured, skipping the scan');
    return true;
  }
  const findings = (await Promise.all(paths.map((p) => scanPath(resolve(ROOT, p), terms)))).flat();
  for (const f of findings) console.error(`privacy: ${f.file}: term ${f.term} near "${f.context}"`);
  if (findings.length === 0) console.log(`privacy: ${paths.length} paths clean`);
  return findings.length === 0;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const ok = await runPrivacyScan(args.length > 0 ? args : PUBLIC_PATHS);
  process.exit(ok ? 0 : 1);
}
