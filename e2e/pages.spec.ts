import { type Page, expect, test } from '@playwright/test';

for (const [path, lang] of [
  ['/', 'en'],
  ['/it/', 'it'],
  ['/projects/', 'en'],
  ['/it/progetti/', 'it'],
  ['/writing/', 'en'],
  ['/it/scritti/', 'it'],
] as const) {
  test(`${path} answers in ${lang}`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
  });
}

/** On a phone the menu is folded behind its button: open it, as a visitor would. */
async function openMenu(page: Page): Promise<void> {
  const button = page.locator('header.nav button.menu');
  if (await button.isVisible()) await button.click();
}

test('deep link lands on section', async ({ page }) => {
  await page.goto('/#experience');
  await page.waitForTimeout(300);
  const top = await page.locator('#experience').evaluate((el) => el.getBoundingClientRect().top);
  expect(Math.abs(top)).toBeLessThan(100);
});

test('the theme word switches the theme', async ({ page }) => {
  await page.goto('/projects/');
  await openMenu(page);
  const button = page.locator('button.theme');
  await expect(button).toBeVisible();
  const before = await page.evaluate(() => document.documentElement.dataset.theme ?? 'system');
  await button.click();
  const after = await page.evaluate(() => document.documentElement.dataset.theme);
  expect(after).not.toBe(before);
  expect(['light', 'dark']).toContain(after);
});

test('every nav control is fully on screen', async ({ page }) => {
  for (const path of ['/', '/it/', '/projects/', '/writing/']) {
    await page.goto(path);
    const cut = await page.evaluate(() =>
      [...document.querySelectorAll('header.nav a, header.nav button')]
        .filter((el) => (el as HTMLElement).offsetParent !== null)
        .filter((el) => {
          const r = el.getBoundingClientRect();
          return r.left < 0 || r.right > innerWidth;
        })
        .map((el) => el.textContent?.trim() || el.getAttribute('aria-label')),
    );
    expect(cut, path).toEqual([]);
  }
});

test('the theme switch sits concentric in the nav, paired with the language switch', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'on phones the switches sit in the folded menu');
  await page.goto('/');
  const m = await page.evaluate(() => {
    const ul = document.querySelector('header.nav ul')!.getBoundingClientRect();
    const theme = document.querySelector('button.theme')!.getBoundingClientRect();
    const lang = document.querySelector('header.nav .lang')!.getBoundingClientRect();
    const writing = document
      .querySelector('header.nav .lang')!
      .closest('li')!
      .previousElementSibling!.getBoundingClientRect();
    return {
      right: ul.right - theme.right,
      top: theme.top - ul.top,
      bottom: ul.bottom - theme.bottom,
      pair: theme.left - lang.right,
      links: lang.left - writing.right,
    };
  });
  expect(Math.abs(m.right - m.top)).toBeLessThanOrEqual(1);
  expect(Math.abs(m.bottom - m.top)).toBeLessThanOrEqual(1);
  expect(m.pair).toBeLessThan(m.links);
});

test('the menu stays at the top while the page scrolls', async ({ page }) => {
  for (const path of ['/', '/projects/', '/writing/php-amqp-consumers/']) {
    await page.goto(path);
    await page.evaluate(() => scrollTo(0, 2500));
    await page.waitForTimeout(200);
    const top = await page.locator('header.nav').evaluate((el) => el.getBoundingClientRect().top);
    expect(Math.abs(top), path).toBeLessThan(2);
    await openMenu(page);
    await expect(page.locator('header.nav button.theme')).toBeInViewport();
  }
});

test('on the home page the menu takes the colours of the chapter, then of the page', async ({
  page,
}) => {
  await page.goto('/');
  await page.evaluate(() => document.getElementById('y2005')?.scrollIntoView({ block: 'start' }));
  await expect(page.locator('header.nav')).toHaveAttribute('data-era', '2005');
  await page.evaluate(() =>
    document.getElementById('projects')?.scrollIntoView({ block: 'start' }),
  );
  await expect(page.locator('header.nav')).not.toHaveAttribute('data-era', /./);
});

test('a browser in dark mode still gets the day page until the visitor switches', async ({
  browser,
}) => {
  const page = await browser.newPage({ colorScheme: 'dark' });
  await page.goto('/projects/');
  const bg = await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
  expect(bg).toBe('rgb(246, 245, 242)');
  await openMenu(page);
  await page.locator('button.theme').click();
  expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe('dark');
  await page.close();
});

test('nothing overflows sideways', async ({ page }) => {
  for (const path of ['/', '/it/', '/projects/', '/writing/', '/writing/php-amqp-consumers/']) {
    await page.goto(path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});

test('the email link works once the page is running', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('a.email')).toHaveAttribute(
    'href',
    /^mailto:dario\.cancelliere@gmail\.com$/,
  );
});

test('an unknown address gets the 404 page', async ({ page }) => {
  const response = await page.goto('/nowhere/');
  expect(response?.status()).toBe(404);
  await expect(page.locator('h1')).toContainText('Nothing here');
});

test('no image is ever stretched', async ({ page }) => {
  for (const path of ['/', '/projects/', '/it/', '/system/']) {
    // The page's load, then each image's own decode below: the set loop streams long after both.
    await page.goto(path, { waitUntil: 'load' });
    await page.evaluate(async () => {
      const images = [...document.images];
      for (const img of images) img.loading = 'eager';
      await Promise.all(
        images.map((img) => (img.complete ? null : img.decode().catch(() => null))),
      );
    });
    const bad = await page.evaluate(() =>
      [...document.images]
        .filter(
          (img) => img.complete && img.naturalWidth > 0 && img.getBoundingClientRect().width > 0,
        )
        .filter((img) => !['cover', 'contain'].includes(getComputedStyle(img).objectFit))
        .filter((img) => {
          const box = img.getBoundingClientRect();
          return (
            Math.abs(box.width / box.height - img.naturalWidth / img.naturalHeight) >
            0.02 * (img.naturalWidth / img.naturalHeight)
          );
        })
        .map((img) => img.getAttribute('src')),
    );
    expect(bad, path).toEqual([]);
  }
});

test('the set plays silent; its sound switch shows once it plays and turns the sound on', async ({
  page,
}) => {
  await page.goto('/');
  const video = page.locator('.intro-art video.loop');
  const sound = page.locator('.intro-art button.sound');
  await expect(sound).toBeHidden();
  await expect
    .poll(() => video.evaluate((v: HTMLVideoElement) => !v.paused && v.currentTime > 0), {
      timeout: 20_000,
    })
    .toBe(true);
  await expect(sound).toBeVisible();
  expect(await video.evaluate((v: HTMLVideoElement) => v.muted)).toBe(true);
  await sound.click();
  expect(await video.evaluate((v: HTMLVideoElement) => v.muted)).toBe(false);
  await expect(sound).toHaveAttribute('aria-pressed', 'true');
});

test('with a real scrollbar showing, nothing overflows sideways', async ({
  playwright,
  baseURL,
  isMobile,
}) => {
  test.skip(isMobile, 'phones draw their scrollbars over the page');
  // Desktop browsers count the scrollbar inside 100vw; headless ones hide it unless asked.
  const browser = await playwright.chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'] });
  const page = await browser.newPage({ viewport: { width: 330, height: 700 } });
  for (const path of ['/', '/it/', '/projects/', '/writing/building-software-with-ai-agents/']) {
    await page.goto(`${baseURL}${path}`);
    const { scroll, client } = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
    }));
    expect(scroll, path).toBeLessThanOrEqual(client);
  }
  await browser.close();
});

test('on a phone the first screen splits evenly, developer on top, and the room scrolls away', async ({
  browser,
  baseURL,
}) => {
  for (const viewport of [
    { width: 412, height: 839 },
    { width: 375, height: 667 },
  ]) {
    const context = await browser.newContext({ viewport, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    await page.goto(`${baseURL}/`);
    const split = await page.evaluate(() => ({
      dev: document.querySelector('.intro-dev')!.getBoundingClientRect(),
      band: document.querySelector('.stage')!.getBoundingClientRect(),
      role: document.querySelector('.intro-dev .role')!.getBoundingClientRect().top,
      menu: document.querySelector('header.nav')!.getBoundingClientRect().bottom,
      chips: document.querySelector('.intro-dev .chips')!.getBoundingClientRect().bottom,
      screen: innerHeight,
    }));
    const at = `${viewport.height}`;
    // The developer's half on top, clear of the menu; the producer's half below; the edge across the middle.
    expect(split.dev.top, at).toBeLessThan(2);
    expect(split.role, at).toBeGreaterThan(split.menu);
    expect(split.chips, at).toBeLessThanOrEqual(split.screen / 2);
    expect(Math.abs(split.band.top - split.screen / 2), at).toBeLessThan(2);
    expect(Math.abs(split.band.bottom - split.screen), at).toBeLessThan(2);
    // Nothing pinned while reading: the room scrolls away with the page.
    await page.evaluate(() =>
      document.getElementById('y2017')!.scrollIntoView({ behavior: 'instant' }),
    );
    const band = await page.evaluate(
      () => document.querySelector('.stage')!.getBoundingClientRect().bottom,
    );
    expect(band, at).toBeLessThan(0);
    await context.close();
  }
});

test('while the phone menu is open the page underneath holds still', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'the menu folds behind its button only on phones');
  await page.goto('/projects/');
  await page.evaluate(() => scrollTo({ top: 600, behavior: 'instant' }));
  // A plain click: Playwright's own would first scroll the pinned bar into view.
  await page.evaluate(() => document.querySelector<HTMLButtonElement>('button.menu')!.click());
  await page.mouse.wheel(0, 800);
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => Math.round(scrollY))).toBe(600);
});

test('links to the old site still land on the right page', async ({ page }) => {
  await page.goto('/blog/2020/09/29/pdf-manipulation-with-rust-and-considerations');
  await expect(page).toHaveURL(/\/writing\/pdf-manipulation-with-rust\/$/);
  await expect(page.locator('h1')).toContainText('PDF');
  await page.goto('/blog/2022/09/22/la-separazione-di-un-monolite/');
  await expect(page).toHaveURL(/\/it\/scritti\/la-separazione-di-un-monolite\/$/);
});
