import { defineConfig, devices } from '@playwright/test';

/** End-to-end checks against the built site (run `npm run build` first). */
export default defineConfig({
  testDir: 'e2e',
  outputDir: 'test-results',
  fullyParallel: true,
  // CI runners are small and draw the room in software: one test at a time, more time for each,
  // and one retry.
  workers: process.env.CI ? 1 : 3,
  retries: process.env.CI ? 1 : 0,
  timeout: process.env.CI ? 60_000 : 30_000,
  expect: { timeout: process.env.CI ? 15_000 : 5_000 },
  reporter: 'line',
  use: {
    baseURL: 'http://localhost:4173',
    // Every page draws the room as a draft: in software the full room takes most of a second a
    // frame, and these tests check behaviour, not looks. The WebGPU test opens its own browser and
    // draws the real thing.
    storageState: {
      cookies: [],
      origins: [
        {
          origin: 'http://localhost:4173',
          localStorage: [{ name: 'room-quality', value: 'draft' }],
        },
      ],
    },
  },
  webServer: {
    command: 'npx tsx scripts/serve.ts 4173',
    url: 'http://localhost:4173/',
    reuseExistingServer: true,
  },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
});
