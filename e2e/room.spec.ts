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

test('the still holds the room’s place until the live room is in, then leaves', async ({
  page,
}) => {
  // The room's script is held back, as on a slow connection; until it is in, the picture stands
  // in for the room.
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route(/\/assets\/room-/, async (route) => {
    await held;
    await route.continue();
  });
  await page.goto('/');
  expect(await page.evaluate(() => document.documentElement.classList.contains('room'))).toBe(true);
  const still = page.locator('.stage .still');
  expect(await still.evaluate((el) => getComputedStyle(el).display)).not.toBe('none');
  expect(await still.evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
  release();
  await expect(page.locator('.stage')).toHaveAttribute('data-live', '', { timeout: 20_000 });
  await expect.poll(() => still.evaluate((el) => getComputedStyle(el).opacity)).toBe('0');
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

test('the standing desk rises when its button is clicked: a glide, not a jump', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'pointer test on desktop');
  await page.goto('/?debug');
  await expect
    .poll(() => page.evaluate(() => window.__room?.ready ?? false), { timeout: 20_000 })
    .toBe(true);
  await page.evaluate(() =>
    document.getElementById('y2026')?.scrollIntoView({ block: 'start', behavior: 'instant' }),
  );
  await expect
    .poll(() => page.evaluate(() => window.__roomDebug?.partPoint('desk-panel-display') ?? null), {
      timeout: 20_000,
    })
    .not.toBeNull();
  await page.waitForTimeout(500);
  const button = (await page.evaluate(() => window.__roomDebug!.partPoint('desk-panel-display')))!;
  await page.mouse.click(button.x, button.y);
  await page.waitForTimeout(600);
  const partway = await page.evaluate(() => window.__room!.deskLift);
  expect(partway).toBeGreaterThan(0);
  expect(partway).toBeLessThan(1);
  await expect
    .poll(() => page.evaluate(() => window.__room!.deskLift), { timeout: 10_000 })
    .toBe(1);
  // Clicked again where it now is, up with the desk, it brings the desk back down.
  await page.waitForTimeout(300);
  const raised = (await page.evaluate(() => window.__roomDebug!.partPoint('desk-panel-display')))!;
  await page.mouse.click(raised.x, raised.y);
  await expect
    .poll(() => page.evaluate(() => window.__room!.deskLift), { timeout: 10_000 })
    .toBe(0);
});

test('the room fills the window, faces the desk, and goes back on a second click', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'the band’s button on desktop; phones have their own test');
  await page.goto('/?debug');
  await expect
    .poll(() => page.evaluate(() => window.__room?.ready ?? false), { timeout: 20_000 })
    .toBe(true);
  const button = page.locator('.stage > .expand');
  // While the intro panel covers the room there is nothing to fill the window with.
  await expect(button).toBeHidden();
  await page.evaluate(() =>
    document.getElementById('y2026')?.scrollIntoView({ block: 'start', behavior: 'instant' }),
  );
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await expect(button).toHaveAttribute('aria-label', 'Close');
  const viewport = page.viewportSize()!;
  const box = (await page.locator('#room > canvas').boundingBox())!;
  expect(box.width).toBeGreaterThan(viewport.width - 2);
  expect(box.height).toBeGreaterThan(viewport.height - 2);
  // Straight on: the screen sits in the middle of the window, and the page under it holds still.
  await page.waitForTimeout(400);
  const screen = (await page.evaluate(() => window.__roomDebug!.screenPoint()))!;
  expect(Math.abs(screen.x - viewport.width / 2)).toBeLessThan(viewport.width * 0.08);
  const before = await page.evaluate(() => scrollY);
  await page.mouse.wheel(0, 800);
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => scrollY)).toBe(before);
  // The same button brings it back.
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  expect((await page.locator('#room > canvas').boundingBox())!.width).toBeLessThan(
    viewport.width * 0.75,
  );
  await expect(page.locator('html')).not.toHaveAttribute('data-room-full');
});

test('Escape closes the full-screen room, once the keyboard is back from the screen', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'needs a keyboard');
  await page.goto('/?debug');
  await expect
    .poll(() => page.evaluate(() => window.__room?.ready ?? false), { timeout: 20_000 })
    .toBe(true);
  await page.evaluate(() =>
    document.getElementById('y2026')?.scrollIntoView({ block: 'start', behavior: 'instant' }),
  );
  const button = page.locator('.stage > .expand');
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  // Typing on the screen first: Escape gives the keyboard back, and only the next one closes.
  await page.waitForTimeout(400);
  const screen = (await page.evaluate(() => window.__roomDebug!.screenPoint()))!;
  await page.mouse.click(screen.x, screen.y);
  await expect(page.locator('.stage-note .mode')).toHaveText(/\S/);
  await page.keyboard.press('Escape');
  await expect(page.locator('.stage-note .mode')).toHaveText('');
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('html')).not.toHaveAttribute('data-room-full');
});

test('on phones each chapter’s box opens its own room full screen', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phone layout');
  await page.goto('/?debug');
  await expect
    .poll(() => page.evaluate(() => window.__room?.ready ?? false), { timeout: 20_000 })
    .toBe(true);
  await page.evaluate(() =>
    document.getElementById('y2017')?.scrollIntoView({ block: 'start', behavior: 'instant' }),
  );
  const button = page.locator('#y2017 .scene > .expand');
  await button.click();
  await expect(page.locator('#y2017 .scene')).toHaveAttribute('data-full', '');
  await expect(page.locator('#y2017 .scene > canvas')).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.__room!.era)).toBe('2017');
  const viewport = page.viewportSize()!;
  const box = (await page.locator('#y2017 .scene > canvas').boundingBox())!;
  expect(box.height).toBeGreaterThan(viewport.height - 2);
  await button.click();
  await expect(page.locator('#y2017 .scene')).not.toHaveAttribute('data-full', '');
});

test('no full screen while the room is halfway between two eras', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the band’s button on desktop');
  await page.goto('/?debug');
  await expect
    .poll(() => page.evaluate(() => window.__room?.ready ?? false), { timeout: 20_000 })
    .toBe(true);
  await page.evaluate(() =>
    document.getElementById('y2026')?.scrollIntoView({ block: 'start', behavior: 'instant' }),
  );
  const button = page.locator('.stage > .expand');
  await expect(button).toBeVisible();
  // Right on the line between the first two chapters: half one desk, half the other.
  await page.evaluate(() => window.__roomDebug!.at(1));
  await expect(button).toBeHidden();
  await page.evaluate(() => window.__roomDebug!.at(1.5));
  await expect(button).toBeVisible();
});

test('a refresh partway down brings the room back at the era of that chapter', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'the band follows the reading position on desktop');
  await page.goto('/?debug');
  await expect
    .poll(() => page.evaluate(() => window.__room?.ready ?? false), { timeout: 20_000 })
    .toBe(true);
  await page.evaluate(() =>
    document.getElementById('y2010')?.scrollIntoView({ block: 'start', behavior: 'instant' }),
  );
  await expect.poll(() => page.evaluate(() => window.__room!.era)).toBe('2010');
  const at = await page.evaluate(() => scrollY);
  await page.reload();
  await expect
    .poll(() => page.evaluate(() => window.__room?.ready ?? false), { timeout: 20_000 })
    .toBe(true);
  expect(Math.abs((await page.evaluate(() => scrollY)) - at)).toBeLessThan(40);
  // No scrolling after the reload: the room has to find its era by itself.
  await page.waitForTimeout(800);
  expect(await page.evaluate(() => window.__room!.era)).toBe('2010');
});

test('on the 404 the screen’s terminal answers: cd takes the visitor somewhere real', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'typing needs a physical keyboard');
  await page.goto('/no/such/page?debug');
  await expect
    .poll(() => page.evaluate(() => window.__room?.ready ?? false), { timeout: 20_000 })
    .toBe(true);
  await page.waitForTimeout(400);
  const point = (await page.evaluate(() => window.__roomDebug!.screenPoint()))!;
  await page.mouse.click(point.x, point.y);
  await page.keyboard.type('cd writing');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/writing\/$/);
});

// Started on the first touch, the room's start fell in the middle of the visitor's first scrolls,
// and on an iPhone the page went white in places and the room came in half drawn.
test('the room starts by itself while the page loads, without waiting for a scroll or a touch', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.locator('.stage')).toHaveAttribute('data-live', '', { timeout: 20_000 });
});

test('on a phone the room holds still while the page scrolls, and draws again once it stops', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'the room moves between chapter boxes on phones');
  await page.goto('/?debug');
  await expect
    .poll(() => page.evaluate(() => window.__room?.ready ?? false), { timeout: 20_000 })
    .toBe(true);
  await page.evaluate(() =>
    document.getElementById('y2026')?.scrollIntoView({ block: 'start', behavior: 'instant' }),
  );
  await page.waitForTimeout(400);
  // A long scroll through several chapters, a step every frame, as a finger would.
  const paintsBefore = await page.evaluate(() => window.__room!.paints);
  const drawn = await page.evaluate(
    () =>
      new Promise<{ frames: number; drawn: number }>((done) => {
        const before = window.__room!.frames;
        let frames = 0;
        const step = () => {
          scrollBy(0, 40);
          frames += 1;
          if (frames < 90) requestAnimationFrame(step);
          else done({ frames, drawn: window.__room!.frames - before });
        };
        requestAnimationFrame(step);
      }),
  );
  // Only a frame for each chapter the room moved into, not one for every frame of the scroll.
  expect(drawn.drawn).toBeLessThan(drawn.frames / 4);
  // Its monitor stays dark through the scroll, and wakes once the visitor stops.
  expect(await page.evaluate(() => window.__room!.paints)).toBe(paintsBefore);
  await expect.poll(() => page.evaluate(() => window.__room!.paints)).toBeGreaterThan(paintsBefore);
  const resting = await page.evaluate(() => window.__room!.frames);
  await expect.poll(() => page.evaluate(() => window.__room!.frames)).toBeGreaterThan(resting + 5);
});

test('the room prepares every era while the visitor reads, not while they scroll', async ({
  page,
}) => {
  await page.goto('/?debug');
  await expect
    .poll(() => page.evaluate(() => window.__room?.ready ?? false), { timeout: 20_000 })
    .toBe(true);
  await expect.poll(() => page.evaluate(() => window.__room!.built), { timeout: 15_000 }).toBe(8);
});
