import { projects } from './projects.ts';
import { roles } from './roles.ts';
import { STACK } from './stack.ts';
import { strings } from './strings.ts';
import type { SiteData } from './types.ts';

export const siteData: SiteData = { projects, roles, stack: STACK, strings };
