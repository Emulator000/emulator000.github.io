import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Draft } from './main.ts';

const yamlString = (s: string) => JSON.stringify(s);

/** Writes a draft as an English note and its Italian twin. Returns the files written. */
export function writeDrafts(drafts: Draft[], root: string, date: string): string[] {
  const files: string[] = [];
  for (const draft of drafts) {
    for (const lang of ['en', 'it'] as const) {
      const entry = draft[lang];
      const dir = join(root, lang, 'writing');
      mkdirSync(dir, { recursive: true });
      const file = join(dir, `${date}-${draft.slug}.md`);
      const front = [
        '---',
        `title: ${yamlString(entry.title)}`,
        `date: ${date}`,
        `description: ${yamlString(entry.description)}`,
        'kind: note',
        ...(lang === 'it' ? [`translationOf: ${draft.slug}`] : []),
        '---',
      ];
      writeFileSync(file, `${front.join('\n')}\n${entry.body.trim()}\n`);
      files.push(file);
    }
  }
  return files;
}
