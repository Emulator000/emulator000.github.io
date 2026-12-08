import { execFileSync } from 'node:child_process';
import { mkdir, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

/**
 * Renders the room once per era with the real engine and saves the stills the page falls back to,
 * plus the social cards. Run against a built site served on :4173 (`npm run build && npm run serve`).
 */
const ERAS = ['2005', '2007', '2010', '2015', '2017', '2023', '2025', '2026'];
const ROOT = join(import.meta.dirname, '..');
const ROOM = join(ROOT, 'public/images/room');
const OG = join(ROOT, 'public/images/og');
const BASE = process.env.SITE_URL ?? 'http://localhost:4173';

const toWebp = (png: string, out: string) =>
  execFileSync('ffmpeg', [
    '-v',
    'error',
    '-y',
    '-i',
    png,
    '-c:v',
    'libwebp',
    '-quality',
    '80',
    out,
  ]);

await mkdir(ROOM, { recursive: true });
await mkdir(OG, { recursive: true });
const browser = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
try {
  const page = await browser.newPage({
    viewport: { width: 2000, height: 1150 },
    deviceScaleFactor: 1,
  });
  for (const era of ERAS) {
    await page.goto(`${BASE}/?still=${era}`);
    await page.waitForFunction(() => window.__room?.ready === true, null, { timeout: 60_000 });
    await page.waitForTimeout(1200);
    const png = join(ROOM, `${era}.png`);
    await page.locator('.stage > canvas').screenshot({ path: png });
    toWebp(png, join(ROOM, `${era}.webp`));
    execFileSync('ffmpeg', [
      '-v',
      'error',
      '-y',
      '-i',
      png,
      '-vf',
      'scale=640:-2',
      '-c:v',
      'libwebp',
      '-quality',
      '78',
      join(ROOM, `${era}-640.webp`),
    ]);
    await rm(png);
    console.log(`still ${era}`);
  }

  // The 404's desk straight on, its screen showing the error, for browsers that cannot run the
  // room. The band is 62svh tall: a 1016-pixel window gives it its 1600 by 630.
  await page.setViewportSize({ width: 1600, height: 1016 });
  await page.goto(`${BASE}/404?still=2026`);
  await page.waitForFunction(() => window.__room?.ready === true, null, { timeout: 60_000 });
  await page.addStyleTag({ content: '.site-header, .nav { visibility: hidden !important; }' });
  await page.waitForTimeout(1200);
  const lostPng = join(ROOM, '404.png');
  await page.locator('#room > canvas').screenshot({ path: lostPng });
  toWebp(lostPng, join(ROOM, '404.webp'));
  execFileSync('ffmpeg', [
    '-v',
    'error',
    '-y',
    '-i',
    lostPng,
    '-vf',
    'scale=640:-2',
    '-c:v',
    'libwebp',
    '-quality',
    '78',
    join(ROOM, '404-640.webp'),
  ]);
  await rm(lostPng);
  console.log('still 404');
  await page.setViewportSize({ width: 2000, height: 1150 });

  // Social cards: the room today, the name set in Besley.
  const still = (await readFile(join(ROOM, '2026.webp'))).toString('base64');
  for (const [lang, line] of [
    ['en', 'Software engineer. Lead engineer at Numen.'],
    ['it', 'Ingegnere del software. Lead engineer in Numen.'],
  ] as const) {
    await page.setViewportSize({ width: 1200, height: 630 });
    await page.goto(`${BASE}/system/`);
    await page.setContent(`<!doctype html><html><head><base href="${BASE}/"><link rel="stylesheet" href="${await page.evaluate(() => document.querySelector<HTMLLinkElement>('link[rel=stylesheet]')!.href)}"></head>
<body style="margin:0;width:1200px;height:630px;display:grid;grid-template-columns:560px 640px;background:#f6f5f2;color:#22252a">
<div style="padding:72px 56px;display:flex;flex-direction:column;justify-content:flex-end">
<p style="font:500 76px/0.98 Besley,serif;letter-spacing:-0.03em;margin:0">Dario Cancelliere</p>
<p style="font:340 26px/1.4 Lexend,sans-serif;color:#585d65;margin:22px 0 0">${line}</p>
<p style="font:400 18px/1 Lexend,sans-serif;color:#2e6a4f;margin:40px 0 0">dariocancelliere.it</p></div>
<div style="background:url(data:image/webp;base64,${still}) 40% 55%/cover"></div></body></html>`);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(400);
    const png = join(OG, `${lang}.png`);
    await page.screenshot({ path: png });
    execFileSync('ffmpeg', [
      '-v',
      'error',
      '-y',
      '-i',
      png,
      '-compression_level',
      '9',
      png.replace('.png', '.tmp.png'),
    ]);
    execFileSync('mv', [png.replace('.png', '.tmp.png'), png]);
    console.log(`card ${lang}`);
  }
} finally {
  await browser.close();
}
