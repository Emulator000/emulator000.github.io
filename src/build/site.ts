import type { Lang } from '../content/types.ts';

export const SITE = {
  origin: 'https://www.dariocancelliere.it',
  name: 'Dario Cancelliere',
  github: 'https://github.com/Emulator000',
  linkedin: 'https://www.linkedin.com/in/dario-cancelliere-5a388543/',
} as const;

/** Fonts preloaded on every page: the body face and the display face, latin subset. */
export const FONT_PRELOADS = ['/fonts/lexend-latin.woff2', '/fonts/besley-latin.woff2'] as const;

export type Section = 'home' | 'projects' | 'writing';

const SECTION_PATHS: Record<Lang, Record<Section, string>> = {
  en: { home: '/', projects: '/projects/', writing: '/writing/' },
  it: { home: '/it/', projects: '/it/progetti/', writing: '/it/scritti/' },
};

export function sectionPath(lang: Lang, section: Section): string {
  return SECTION_PATHS[lang][section];
}

export function postPath(lang: Lang, slug: string): string {
  return `${sectionPath(lang, 'writing')}${slug}/`;
}

export function absolute(path: string): string {
  return `${SITE.origin}${path}`;
}

export function otherLang(lang: Lang): Lang {
  return lang === 'en' ? 'it' : 'en';
}
