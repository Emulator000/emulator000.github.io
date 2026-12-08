import { defineConfig, devices } from '@playwright/test';

/** End-to-end checks against the built site (run `npm run build` first). */
export default defineConfig({
  testDir: 'e2e',
  outputDir: 'test-results',
  fullyParallel: true,
  // CI runners are smaller and draw the room in software: fewer at once, and one retry.
  workers: process.env.CI ? 2 : 3,
  retries: process.env.CI ? 1 : 0,
  reporter: 'line',
  use: { baseURL: 'http://localhost:4173' },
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
