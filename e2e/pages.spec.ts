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
