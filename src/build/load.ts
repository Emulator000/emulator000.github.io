import { join } from 'node:path';
import { siteData } from '../content/data.ts';
import type { Content } from '../content/types.ts';
import { loadContent } from './content.ts';

export const ROOT = join(import.meta.dirname, '../..');

export function loadSite(): Promise<Content> {
  return loadContent(join(ROOT, 'content'), siteData);
}
