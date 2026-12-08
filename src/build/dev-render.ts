import type { Assets } from './head.ts';
import { loadSite } from './load.ts';
import { routes } from './routes.ts';

/** Renders one path for the dev server, reading content fresh on every request. */
export async function renderPath(path: string, assets: Assets): Promise<string | null> {
  const content = await loadSite();
  const target = path.endsWith('/') || path.endsWith('.html') ? path : `${path}/`;
  const match = routes(content).find((r) => r.path === target);
  return match ? match.render(content, assets) : null;
}
