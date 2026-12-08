import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { projects } from '../../src/content/projects.ts';
import { roles } from '../../src/content/roles.ts';
import { strings } from '../../src/content/strings.ts';
import { TECH } from '../../src/content/tech.ts';
import type { Lang } from '../../src/content/types.ts';

/**
 * The rules the site's words keep, whoever rewrites them: the home page, the interface, the
 * projects, the roles, the notes on each technology and the article on working with agents.
 */
const ROOT = join(import.meta.dirname, '../../content');
const HOME_FILES = ['overview.md', 'now.md', 'music.md'];
const ARTICLE: Record<Lang, string> = {
  en: 'writing/2026-12-08-building-software-with-ai-agents.md',
  it: 'writing/2026-12-08-sviluppare-software-con-gli-agenti-ai.md',
};

function files(lang: Lang): Record<string, string> {
  const out: Record<string, string> = {};
  for (const name of HOME_FILES) out[name] = readFileSync(join(ROOT, lang, name), 'utf8');
  for (const name of readdirSync(join(ROOT, lang, 'story')))
    out[`story/${name}`] = readFileSync(join(ROOT, lang, 'story', name), 'utf8');
  out[ARTICLE[lang]] = readFileSync(join(ROOT, lang, ARTICLE[lang]), 'utf8');
  return out;
}

function data(lang: Lang): string[] {
  const named = (n: string | Record<Lang, string>) => (typeof n === 'string' ? n : n[lang]);
  return [
    ...Object.values(strings[lang]),
    ...projects.map((p) => p.summary[lang]),
    ...roles.flatMap((r) => [r.summary[lang], r.title[lang], r.place[lang], named(r.company)]),
    ...TECH.flatMap((g) => g.items.map((t) => t.note[lang])),
  ];
}

/** Everything a reader sees, in one language. */
function words(lang: Lang): string {
  return [...Object.values(files(lang)), ...data(lang)].join('\n');
}

describe('the site’s words', () => {
  test.each(['en', 'it'] as const)('never call Numen’s lead engineer anything else (%s)', (lang) => {
    expect(words(lang)).not.toMatch(/founder|cofondat|\bfondatore\b|\bCTO\b|\bsoci[oa]\b|investor|funding|finanziament/i);
  });

  test.each(['en', 'it'] as const)('offer no work: not looking for any (%s)', (lang) => {
    expect(words(lang)).not.toMatch(
      /hire me|open to work|available for|consult|\bCV\b|curriculum|résumé|disponibile per|collaborazion/i,
    );
  });

  test('in Italian, software is “il software”, never “i programmi”', () => {
    expect(words('it')).not.toMatch(/\bprogramm[ai]\b/i);
  });

  test('the first screen keeps the line he chose', () => {
    expect(strings.en['versus.dev.since']).toBe('Developing since 2005');
    expect(strings.it['versus.dev.since']).toBe('Sviluppo software dal 2005');
    expect(strings.it['writing.title']).toBe('Articoli');
  });

  test.each(['en', 'it'] as const)('no em dashes in the prose (%s)', (lang) => {
    expect(words(lang)).not.toContain('—');
  });

  test('each music name drawn in one language is drawn in the other', () => {
    const en = files('en');
    const it = files('it');
    const marks = (text: string) => [...text.matchAll(/\{\{m\d\}\}/g)].map((m) => m[0]).sort();
    for (const name of Object.keys(en)) {
      const other = name === ARTICLE.en ? ARTICLE.it : name;
      expect(marks(it[other] ?? ''), name).toEqual(marks(en[name]!));
    }
  });
});
