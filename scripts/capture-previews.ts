import { execFileSync } from 'node:child_process';
import { mkdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

/**
 * The current projects' own pages, captured from the top at 2x in 16:10 and saved as WebP at
 * 800 and 1600 pixels wide, in the site's dark version where it has one. Nothing on the page is clicked.
 */
export const PREVIEWS: Record<string, string> = {
  numen: 'https://numen.it/',
  driftengine: 'https://driftengine.dev/',
  driftedit: 'https://driftedit.app/',
  driftcut: 'https://driftcut.app/',
  fruitagent: 'https://fruitagent.ai/',
  turnframe: 'https://turnframe.rs/',
  cardroid: 'https://cardroid.cc/',
};

/** Sites captured light: DriftEdit's dark headline is nearly invisible on its own site for now. */
const LIGHT_ONLY = new Set(['driftedit']);

const OUT = join(import.meta.dirname, '../public/images/projects');

if (import.meta.url === `file://${process.argv[1]}`) {
  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch();
  const only = process.argv.slice(2);
  for (const [name, url] of Object.entries(PREVIEWS)) {
    if (only.length > 0 && !only.includes(name)) continue;
    const page = await browser.newPage({
      viewport: { width: 1280, height: 800 },
      deviceScaleFactor: 2,
      // Always the dark version, where a site has one.
      colorScheme: LIGHT_ONLY.has(name) ? 'light' : 'dark',
    });
    await page.goto(url, { waitUntil: 'load', timeout: 45_000 });
    await page.waitForTimeout(6000);
    // A cookie banner is not part of the project: hide it, never answer it.
    await page.evaluate(() => {
      for (const el of document.querySelectorAll<HTMLElement>('body *')) {
        const style = getComputedStyle(el);
        if (
          (style.position === 'fixed' || style.position === 'sticky') &&
          /cookie/i.test(el.textContent ?? '')
        )
          el.style.display = 'none';
      }
    });
    const png = join(OUT, `${name}.png`);
    await page.screenshot({ path: png, type: 'png' });
    await page.close();
    for (const width of [800, 1600])
      execFileSync('ffmpeg', [
        '-v',
        'error',
        '-y',
        '-i',
        png,
        '-vf',
        `scale=${width}:-2:flags=lanczos`,
        '-c:v',
        'libwebp',
        '-quality',
        '84',
        join(OUT, `${name}-${width}.webp`),
      ]);
    await rm(png);
    console.log(`captured ${name}`);
  }
  // Today's desk shows numen.it on the 49-inch, 32:9 screen: a capture at its own shape, so the room
  // neither stretches nor crops it.
  if (only.length === 0 || only.includes('numen-wide')) {
    const page = await browser.newPage({
      viewport: { width: 2842, height: 800 },
      deviceScaleFactor: 1,
      colorScheme: 'dark',
    });
    await page.goto(PREVIEWS.numen!, { waitUntil: 'load', timeout: 45_000 });
    await page.waitForTimeout(6000);
    await page.evaluate(() => {
      for (const el of document.querySelectorAll<HTMLElement>('body *')) {
        const style = getComputedStyle(el);
        if (
          (style.position === 'fixed' || style.position === 'sticky') &&
          /cookie/i.test(el.textContent ?? '')
        )
          el.style.display = 'none';
      }
    });
    const png = join(OUT, 'numen-wide.png');
    await page.screenshot({ path: png, type: 'png' });
    await page.close();
    execFileSync('ffmpeg', [
      '-v',
      'error',
      '-y',
      '-i',
      png,
      '-vf',
      'scale=2273:640:flags=lanczos',
      '-c:v',
      'libwebp',
      '-quality',
      '84',
      join(OUT, '../room/numen-wide.webp'),
    ]);
    await rm(png);
    console.log('captured numen-wide');
  }
  await browser.close();
}
