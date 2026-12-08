import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadTerms, scanText } from '../../src/build/privacy.ts';
import { type ActivityItem, fetchActivity } from './activity.ts';
import { type LinkedInPost, fetchPublicPost } from './linkedin.ts';
import { writeDrafts } from './write.ts';

export interface DraftEntry {
  title: string;
  description: string;
  body: string;
}

export interface Draft {
  slug: string;
  en: DraftEntry;
  it: DraftEntry;
}

export interface PipelineDeps {
  items: (ActivityItem | LinkedInPost)[];
  draft(item: ActivityItem | LinkedInPost): Promise<Draft>;
  terms: string[] | null;
  /** The content folder the drafts are written into. */
  root: string;
  date: string;
  /** Runs git and gh. Left out in a dry run. */
  exec?: (command: string, args: string[]) => string;
  /** Other files to commit with the drafts, like the list of items already drafted. */
  extraFiles?: string[];
}

/** Drafts every item, refuses the whole batch if any draft fails the privacy scan, then opens a PR. */
export async function runPipeline(
  deps: PipelineDeps,
): Promise<{ ok: boolean; files: string[]; reason?: string }> {
  if (deps.items.length === 0) return { ok: true, files: [] };
  const drafts: Draft[] = [];
  for (const item of deps.items) drafts.push(await deps.draft(item));

  if (deps.terms) {
    for (const draft of drafts) {
      const text = [
        draft.slug,
        draft.en.title,
        draft.en.description,
        draft.en.body,
        draft.it.title,
        draft.it.description,
        draft.it.body,
      ].join('\n');
      const findings = scanText(`draft:${draft.slug}`, text, deps.terms);
      if (findings.length > 0)
        return {
          ok: false,
          files: [],
          reason: `draft ${draft.slug} failed the privacy scan (${findings.map((f) => f.term).join(', ')})`,
        };
    }
  }

  const files = writeDrafts(drafts, deps.root, deps.date);
  if (deps.exec) {
    const branch = `drafts/${deps.date}`;
    deps.exec('git', ['switch', '-c', branch]);
    deps.exec('git', ['add', ...files, ...(deps.extraFiles ?? [])]);
    deps.exec('git', ['commit', '-m', `drafts: ${deps.date}`]);
    deps.exec('git', ['push', '-u', 'origin', branch]);
    const list = drafts.map((d) => `- ${d.en.title}`).join('\n');
    deps.exec('gh', [
      'pr',
      'create',
      '--title',
      `Drafts for ${deps.date}`,
      '--body',
      `New drafts from GitHub and LinkedIn. Edit them in your own words, then merge to publish, or close to drop them.\n\n${list}`,
    ]);
  }
  return { ok: true, files };
}

const ROOT = join(import.meta.dirname, '../..');
const SEEN = join(ROOT, 'content/.pipeline-seen.json');

/** A few of his own chapters, so the drafts start from his voice. */
function voiceSamples(): string[] {
  const dir = join(ROOT, 'content/en/story');
  return readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .slice(-3)
    .map((f) =>
      readFileSync(join(dir, f), 'utf8')
        .replace(/^---[\s\S]*?---\n/, '')
        .trim(),
    );
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const linkedin = args[args.indexOf('--linkedin') + 1];
  const date = new Date().toISOString().slice(0, 10);
  const seen = new Set<string>(
    existsSync(SEEN) ? (JSON.parse(readFileSync(SEEN, 'utf8')) as string[]) : [],
  );

  let items: (ActivityItem | LinkedInPost)[];
  if (dryRun) {
    items = [
      {
        id: 'repo:0',
        kind: 'repo',
        repo: 'Emulator000/example',
        url: 'https://github.com/Emulator000/example',
        title: 'example',
        body: 'An example repository for the dry run.',
        date,
      },
    ];
  } else if (args.includes('--linkedin') && linkedin) {
    items = [await fetchPublicPost(linkedin)];
  } else {
    const since = new Date(Date.now() - 2 * 86_400_000);
    items = await fetchActivity(since, { seen, token: process.env.GITHUB_TOKEN });
  }

  const draft = dryRun
    ? async (item: ActivityItem | LinkedInPost): Promise<Draft> => ({
        slug: 'example-note',
        en: {
          title: 'An example note',
          description: 'What a draft looks like.',
          body: `A dry-run note about ${'kind' in item ? item.title : item.url}.`,
        },
        it: {
          title: 'Una nota di esempio',
          description: 'Com’è fatta una bozza.',
          body: 'Una nota di prova, senza chiamare il modello.',
        },
      })
    : async (item: ActivityItem | LinkedInPost) =>
        (await import('./draft.ts')).draftEntry(item, voiceSamples());

  if (!dryRun && items.length > 0) {
    for (const item of items) if ('id' in item) seen.add(item.id);
    writeFileSync(SEEN, `${JSON.stringify([...seen].sort(), null, 2)}\n`);
  }

  const result = await runPipeline({
    items,
    draft,
    terms: loadTerms(process.env, join(ROOT, '.local/forbidden.txt')),
    root: dryRun ? mkdtempSync(join(tmpdir(), 'drafts-')) : join(ROOT, 'content'),
    date,
    ...(dryRun
      ? {}
      : {
          exec: (command: string, a: string[]) =>
            execFileSync(command, a, { cwd: ROOT, encoding: 'utf8' }),
          extraFiles: [SEEN],
        }),
  });
  if (!result.ok) {
    console.error(result.reason);
    process.exit(1);
  }
  console.log(
    result.files.length ? `drafted:\n${result.files.join('\n')}` : 'nothing new to draft',
  );
}
