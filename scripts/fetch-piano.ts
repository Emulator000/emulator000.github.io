import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/**
 * Fetches the Salamander Grand Piano notes the site's piano uses (CC BY 3.0, Alexander Holm),
 * trims each to three seconds with a fade, and saves small mono MP3s. Needs ffmpeg.
 */
const NOTES = ['C2', 'Fs2', 'C3', 'Fs3', 'C4', 'Fs4', 'C5', 'Fs5', 'C6'];
const SOURCE = 'https://tonejs.github.io/audio/salamander/';
const OUT = join(import.meta.dirname, '../public/audio/piano');

await mkdir(OUT, { recursive: true });
const work = await mkdtemp(join(tmpdir(), 'piano-'));
try {
  for (const note of NOTES) {
    const response = await fetch(`${SOURCE}${note}.mp3`);
    if (!response.ok) throw new Error(`${note}: HTTP ${response.status}`);
    const raw = join(work, `${note}.mp3`);
    await writeFile(raw, Buffer.from(await response.arrayBuffer()));
    execFileSync('ffmpeg', [
      '-v',
      'error',
      '-y',
      '-i',
      raw,
      '-t',
      '3',
      '-af',
      'afade=t=out:st=2.2:d=0.8',
      '-ac',
      '1',
      '-b:a',
      '96k',
      join(OUT, `${note}.mp3`),
    ]);
    console.log(`saved ${note}`);
  }
  await writeFile(
    join(OUT, 'CREDITS.txt'),
    'Piano samples: Salamander Grand Piano by Alexander Holm, licensed CC BY 3.0\n(https://creativecommons.org/licenses/by/3.0/). Trimmed to three seconds and converted to mono MP3.\n',
  );
} finally {
  await rm(work, { recursive: true, force: true });
}
