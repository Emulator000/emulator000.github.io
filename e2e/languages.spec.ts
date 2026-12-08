import { expect, test } from '@playwright/test';

const PAIRS: [string, string][] = [
  ['/', '/it/'],
  ['/projects/', '/it/progetti/'],
  ['/writing/', '/it/scritti/'],
  ['/writing/splitting-a-monolith/', '/it/scritti/la-separazione-di-un-monolite/'],
];

for (const [en, it] of PAIRS) {
  test(`${en} and ${it} point at each other`, async ({ page }) => {
    await page.goto(en);
    await expect(page.locator('a[hreflang="it"]').first()).toHaveAttribute('href', it);
    await page.goto(it);
    await expect(page.locator('a[hreflang="en"]').first()).toHaveAttribute('href', en);
  });
}

test('an English post without an Italian version links to the Italian writing index', async ({
  page,
}) => {
  await page.goto('/writing/cache-structs-in-rust/');
  await expect(page.locator('a[hreflang="it"]').first()).toHaveAttribute('href', '/it/scritti/');
});
