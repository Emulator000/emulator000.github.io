import type { Plugin } from 'vite';
import type { Assets } from './head.ts';

const DEV_ASSETS: Assets = { css: ['/src/styles/site.css'], entry: '/src/client/main.ts' };

/** Serves the generated pages from the dev server, rendered on each request. */
export function sitePages(): Plugin {
  return {
    name: 'site-pages',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url ?? '/', 'http://localhost');
        if (req.method === 'GET' && /^\/media\/n-[0-9a-f]{8}\.svg$/.test(url.pathname)) {
          // The drawn names' file, which the build writes next to the pages.
          const { NAMES } = (await server.ssrLoadModule(
            '/src/build/drawn.ts',
          )) as typeof import('./drawn.ts');
          res.setHeader('Content-Type', 'image/svg+xml');
          return res.end(NAMES.body);
        }
        const isPage =
          req.method === 'GET' && !/\.[a-z0-9]+$/i.test(url.pathname.replace(/\.html$/, ''));
        if (!isPage) return next();
        try {
          const mod = (await server.ssrLoadModule(
            '/src/build/dev-render.ts',
          )) as typeof import('./dev-render.ts');
          const page = await mod.renderPath(url.pathname, DEV_ASSETS);
          if (page === null) return next();
          const out = await server.transformIndexHtml(url.pathname, page);
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.end(out);
        } catch (error) {
          next(error);
        }
      });
    },
  };
}
