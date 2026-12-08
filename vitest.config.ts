import { defineConfig } from 'vitest/config';

// Client tests opt into jsdom with a `// @vitest-environment jsdom` line at the top of the file.
export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
  },
});
