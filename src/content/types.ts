export type Lang = 'en' | 'it';
export const LANGS: readonly Lang[] = ['en', 'it'];
export type Localized<T = string> = Record<Lang, T>;

export type EraId = '2005' | '2007' | '2010' | '2015' | '2017' | '2023' | '2025' | '2026';
export const ERA_IDS: readonly EraId[] = ['2005', '2007', '2010', '2015', '2017', '2023', '2025', '2026'];

export interface Chapter {
  lang: Lang;
  era: EraId;
  title: string;
  years: string;
  place: string;
  html: string;
}

export interface Post {
  lang: Lang;
  slug: string;
  title: string;
  date: string;
  description: string;
  kind: 'post' | 'note';
  html: string;
  translationOf?: string;
}

/** A proper name stays as it is; a description is written in each language. */
export type Name = string | Localized;

export const nameIn = (name: Name, lang: Lang): string => (typeof name === 'string' ? name : name[lang]);

export interface Project {
  slug: string;
  name: Name;
  url?: string;
  repo?: string;
  years: string;
  status: 'featured' | 'now' | 'earlier';
  summary: Localized;
  stack: string[];
  logo?: string;
  /** Base path of a 16:10 capture, saved as `-800.webp` and `-1600.webp`. */
  preview?: string;
}

export interface Role {
  company: Name;
  url?: string;
  logo?: string;
  title: Localized;
  place: Localized;
  from: string;
  to?: string;
  summary: Localized;
  featured?: boolean;
  /** The company has since become an Italian unicorn. */
  unicorn?: boolean;
}

/** A technology on the timeline: the years it was part of the work, `null` for "to today". */
export interface Strand {
  name: Name;
  spans: readonly (readonly [from: number, to: number | null])[];
}

/** The introduction before the chapters. */
export interface Overview {
  title: string;
  html: string;
}

export interface SiteData {
  projects: Project[];
  roles: Role[];
  stack: Strand[];
  strings: Localized<Record<string, string>>;
}

export interface Content extends SiteData {
  chapters: Chapter[];
  posts: Post[];
  overview?: Localized<Overview>;
  music?: Localized<Overview>;
  now?: Localized<Overview>;
}
