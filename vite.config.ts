import { defineConfig } from 'vite';
import { sitePages } from './src/build/vite-plugin.ts';

export default defineConfig({
  publicDir: 'public',
  appType: 'custom',
  plugins: [sitePages()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    manifest: true,
    target: 'es2022',
    rollupOptions: {
      input: { main: 'src/client/main.ts', site: 'src/styles/site.css' },
    },
  },
});
