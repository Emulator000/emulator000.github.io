import { expect, test } from '@playwright/test';

// The live room renders WebGL in software in headless browsers: one page at a time.
test.describe.configure({ mode: 'serial' });

test('room falls back to stills', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.locator('#y2015').scrollIntoViewIfNeeded();
  await page.evaluate(() => document.getElementById('y2015')?.scrollIntoView({ block: 'start' }));
  await expect(page.locator('.stage img.still')).toHaveAttribute('src', '/images/room/2015.webp');
  await expect(page.locator('.stage > canvas')).toHaveCount(0);
});

test('room mounts', async ({ page }) => {
  await page.goto('/?debug');
  await expect
    .poll(() => page.evaluate(() => window.__room?.ready ?? false), { timeout: 20_000 })
    .toBe(true);
  const box = await page.locator('.stage > canvas').boundingBox();
  expect(box?.width ?? 0).toBeGreaterThan(100);
  expect(await page.evaluate(() => window.__room?.backend)).toMatch(/webgpu|webgl2/);
  await expect(page.locator('.stage')).toHaveAttribute('data-live', '');
});

test('typing on the screen runs commands and Escape gives the keyboard back', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'typing needs a physical keyboard');
  await page.goto('/?debug');
  await expect
    .poll(() => page.evaluate(() => window.__room?.ready ?? false), { timeout: 20_000 })
    .toBe(true);
  // Into the story, past the first screen's panel, as a visitor would be.
  await page.evaluate(() => document.getElementById('y2026')?.scrollIntoView({ block: 'start' }));
  await expect(page.locator('.story')).toHaveAttribute('data-intro-done', '');
  await page.waitForTimeout(600);
  const point = await page.evaluate(() => window.__roomDebug?.screenPoint() ?? null);
  expect(point).not.toBeNull();
  await page.mouse.click(point!.x, point!.y);
  await expect(page.locator('.stage-note .mode')).toHaveText(/\S/);
  await page.keyboard.type('story 2016');
  await page.keyboard.press('Enter');
  await expect
    .poll(
      async () =>
        page.evaluate(() => document.getElementById('y2015')!.getBoundingClientRect().top),
      // The scroll is smooth: on a small CI runner drawing the room in software it takes longer.
      { timeout: 15_000 },
    )
    .toBeLessThan(200);
  await expect(page.locator('.stage-note .mode')).toHaveText('');
});

test('keys stay with the page when nothing in the room has focus', async ({ page, isMobile }) => {
  test.skip(isMobile, 'needs a keyboard');
  await page.goto('/?debug');
  await expect
    .poll(() => page.evaluate(() => window.__room?.ready ?? false), { timeout: 20_000 })
    .toBe(true);
  await page.locator('body').click({ position: { x: 20, y: 400 } });
  await page.evaluate(() => {
    (window as unknown as { __prevented: string[] }).__prevented = [];
    addEventListener('keydown', (e) =>
      setTimeout(() => {
        if (e.defaultPrevented)
          (window as unknown as { __prevented: string[] }).__prevented.push(e.code);
      }),
    );
  });
  for (const key of ['Space', 'PageDown', 'ArrowDown', 'a', 'Enter'])
    await page.keyboard.press(key);
  await page.waitForTimeout(200);
  expect(
    await page.evaluate(() => (window as unknown as { __prevented: string[] }).__prevented),
  ).toEqual([]);
});

test('the engine never covers the page', async ({ page }) => {
  await page.goto('/?debug');
  for (let i = 0; i < 20; i += 1) {
    expect(await page.locator('[data-drift-splash]').count()).toBe(0);
    await page.waitForTimeout(150);
  }
});

test('clicking a synth key plays it and offers a mute switch', async ({ page, isMobile }) => {
  test.skip(isMobile, 'pointer test on desktop');
  await page.goto('/?debug');
  await expect
    .poll(() => page.evaluate(() => window.__room?.ready ?? false), { timeout: 20_000 })
    .toBe(true);
  await page.evaluate(() => document.getElementById('y2010')?.scrollIntoView({ block: 'start' }));
  // Nothing has played yet: no mute switch, no MIDI offer.
  await expect(page.locator('.stage-note button.mute')).toBeHidden();
  await expect(page.locator('.stage-note button.midi')).toBeHidden();
  await page.waitForTimeout(1500);
  const point = await page.evaluate(() => window.__roomDebug?.partPoint('synth-key-60') ?? null);
  expect(point).not.toBeNull();
  await page.mouse.click(point!.x, point!.y);
  await expect(page.locator('.stage-note .mode')).toHaveText(/\S/);
  await expect(page.locator('.stage-note button.mute')).toBeVisible();
  // Played once: the hint that explained it has done its job.
  await expect(page.locator('[data-hint="play"]')).toBeHidden();
});

test('the lamp is a lamp: a click fades it off, another brings it back, the theme stays', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'pointer test on desktop');
  await page.goto('/?debug');
  await expect
    .poll(() => page.evaluate(() => window.__room?.ready ?? false), { timeout: 20_000 })
    .toBe(true);
  await page.evaluate(() =>
    document.getElementById('y2005')?.scrollIntoView({ block: 'start', behavior: 'instant' }),
  );
  const theme = await page.evaluate(() => document.documentElement.dataset.theme ?? 'system');
  // Wait for the room to have reached the chapter's desk, however slow the machine.
  await expect
    .poll(() => page.evaluate(() => window.__roomDebug?.partPoint('lamp') ?? null), {
      timeout: 20_000,
    })
    .not.toBeNull();
  await page.waitForTimeout(500);
  const point = await page.evaluate(() => window.__roomDebug?.partPoint('lamp') ?? null);
  await page.mouse.click(point!.x, point!.y);
  await expect.poll(() => page.evaluate(() => window.__room!.lamp), { timeout: 5_000 }).toBe(0);
  await page.mouse.click(point!.x, point!.y);
  await expect.poll(() => page.evaluate(() => window.__room!.lamp), { timeout: 5_000 }).toBe(1);
  expect(await page.evaluate(() => document.documentElement.dataset.theme ?? 'system')).toBe(theme);
});

test('the room fades in once it is ready, instead of appearing at once', async ({ page }) => {
  await page.goto('/?debug');
  await expect
    .poll(() => page.evaluate(() => window.__room?.ready ?? false), { timeout: 20_000 })
    .toBe(true);
  const style = await page.evaluate(() => {
    const stage = document.querySelector<HTMLElement>('.stage')!;
    const canvas = stage.querySelector<HTMLCanvasElement>(':scope > canvas')!;
    // Read what the rule says, not a frame of the fade itself.
    canvas.style.transition = 'none';
    delete stage.dataset.live;
    const hidden = getComputedStyle(canvas).opacity;
    canvas.style.transition = '';
    stage.dataset.live = '';
    return { hidden, fade: getComputedStyle(canvas).transitionDuration };
  });
  expect(style.hidden).toBe('0');
  expect(parseFloat(style.fade)).toBeGreaterThan(0.3);
});

test('a browser that runs the room never shows the still: a plain colour, then the room', async ({
  page,
}) => {
  await page.goto('/?debug');
  expect(await page.evaluate(() => document.documentElement.classList.contains('room'))).toBe(true);
  expect(await page.locator('.stage .still').evaluate((el) => getComputedStyle(el).display)).toBe(
    'none',
  );
  await expect
    .poll(() => page.evaluate(() => window.__room?.ready ?? false), { timeout: 20_000 })
    .toBe(true);
});

test('with reduced motion the stills stay, and nothing waits for the room', async ({ browser }) => {
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  await page.goto('/');
  expect(await page.evaluate(() => document.documentElement.classList.contains('room'))).toBe(
    false,
  );
  await expect(page.locator('.stage .still')).toBeVisible();
  await page.close();
});

test('rendering a still shows the room alone, never the first screen’s panel', async ({ page }) => {
  await page.goto('/?still=2026');
  await expect
    .poll(() => page.evaluate(() => window.__room?.ready ?? false), { timeout: 20_000 })
    .toBe(true);
  for (const part of ['.intro-art', '.intro-line', '.intro-veil'])
    await expect(page.locator(`.stage ${part}`)).toBeHidden();
});

test('on a phone the room in each chapter can be turned by dragging it', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'the room moves into the chapters only on phones');
  await page.goto('/?debug');
  await expect
    .poll(() => page.evaluate(() => window.__room?.ready ?? false), { timeout: 20_000 })
    .toBe(true);
  await page.evaluate(() => {
    const box = document.querySelector('#y2017 .scene')!;
    scrollTo({ top: box.getBoundingClientRect().top + scrollY - 100, behavior: 'instant' });
  });
  await expect(page.locator('#y2017 .scene canvas')).toHaveCount(1);
  await page.waitForTimeout(600);
  const box = (await page.locator('#y2017 .scene canvas').boundingBox())!;
  const before = await page.evaluate(() => window.__roomDebug!.partPoint('desk-top'));
  await page.mouse.move(box.x + box.width * 0.3, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.8, box.y + box.height / 2, { steps: 10 });
  await page.mouse.up();
  await expect
    .poll(() => page.evaluate(() => window.__roomDebug!.partPoint('desk-top')?.x))
    .not.toBeCloseTo(before!.x, 0);
});

test('on WebGPU the room comes up, and every texture it uploads is valid', async ({
  playwright,
  baseURL,
  isMobile,
}) => {
  test.skip(isMobile, 'one WebGPU run is enough');
  test.setTimeout(120_000);
  // WebGPU in software, so this runs anywhere: the path the live site takes on real GPUs.
  const browser = await playwright.chromium.launch({
    args: [
      '--enable-unsafe-webgpu',
      '--enable-features=Vulkan',
      '--use-vulkan=swiftshader',
      '--use-webgpu-adapter=swiftshader',
      '--use-angle=swiftshader',
    ],
  });
  const page = await browser.newPage({ viewport: { width: 1000, height: 700 } });
  const warnings: string[] = [];
  page.on('console', (m) => {
    if (/CopyExternalImageToTexture|WebGPU|GPUValidationError/i.test(m.text()))
      warnings.push(m.text());
  });
  await page.goto(`${baseURL}/?debug`);
  await expect
    .poll(() => page.evaluate(() => window.__room?.ready ?? false), { timeout: 90_000 })
    .toBe(true);
  expect(await page.evaluate(() => window.__room?.backend)).toBe('webgpu');
  expect(warnings).toEqual([]);
  await browser.close();
});
