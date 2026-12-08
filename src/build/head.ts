import type { Lang } from '../content/types.ts';
import { type SafeHtml, html, raw } from './html.ts';
import { FONT_PRELOADS, SITE, absolute } from './site.ts';

export interface PageMeta {
  lang: Lang;
  path: string;
  title: string;
  description: string;
  alternate: string;
  ogImage: string;
  noindex?: boolean;
  kind: 'home' | 'page' | 'post';
  /** For an article: its own title, without the site's name, and the day it came out. */
  article?: { headline: string; published: string };
}

export interface Assets {
  css: string[];
  entry: string;
}

const LOCALES: Record<Lang, string> = { en: 'en_US', it: 'it_IT' };

const json = (data: unknown) => JSON.stringify(data).replace(/</g, '\\u003c');

function person(meta: PageMeta): string {
  return json({
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: SITE.name,
    url: absolute('/'),
    description: meta.description,
    jobTitle: 'Lead Engineer',
    worksFor: { '@type': 'Organization', name: 'Numen', url: 'https://numen.it' },
    sameAs: [SITE.github, SITE.linkedin],
  });
}

function posting(meta: PageMeta, article: NonNullable<PageMeta['article']>): string {
  return json({
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: article.headline,
    description: meta.description,
    datePublished: article.published,
    inLanguage: meta.lang,
    url: absolute(meta.path),
    image: absolute(meta.ogImage),
    author: { '@type': 'Person', name: SITE.name, url: absolute('/') },
  });
}

/** Sets the theme before the first paint, so a stored choice never flashes the other one. */
/**
 * Runs before the first paint: the stored theme, and whether the room will run here. A browser
 * that runs it never paints the still; the stage keeps the story's colour until the room fades in.
 */
const THEME_BOOT =
  "var d=document.documentElement;d.classList.add('js');try{var t=localStorage.getItem('theme');if(t==='light'||t==='dark')d.dataset.theme=t}catch(e){}" +
  "try{var c=navigator.connection||{};if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&('gpu' in navigator||typeof WebGL2RenderingContext!=='undefined')&&!c.saveData&&!/^(slow-2g|2g|3g)$/.test(c.effectiveType||''))d.classList.add('room')}catch(e){}";

export function head(meta: PageMeta, assets: Assets): SafeHtml {
  const en = meta.lang === 'en' ? meta.path : meta.alternate;
  const it = meta.lang === 'it' ? meta.path : meta.alternate;
  const other: Lang = meta.lang === 'en' ? 'it' : 'en';
  return html`<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${meta.title}</title>
<meta name="description" content="${meta.description}">
${meta.noindex ? raw('<meta name="robots" content="noindex">\n') : ''}<link rel="canonical" href="${absolute(meta.path)}">
<link rel="alternate" hreflang="en" href="${absolute(en)}">
<link rel="alternate" hreflang="it" href="${absolute(it)}">
<link rel="alternate" hreflang="x-default" href="${absolute(en)}">
<meta name="theme-color" content="#F6F5F2">
<meta property="og:type" content="${meta.kind === 'post' ? 'article' : 'website'}">
<meta property="og:site_name" content="${SITE.name}">
<meta property="og:title" content="${meta.title}">
<meta property="og:description" content="${meta.description}">
<meta property="og:url" content="${absolute(meta.path)}">
<meta property="og:image" content="${absolute(meta.ogImage)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="${LOCALES[meta.lang]}">
<meta property="og:locale:alternate" content="${LOCALES[other]}">
${
  meta.article
    ? html`<meta property="article:published_time" content="${meta.article.published}">
`
    : ''
}<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="alternate" type="application/rss+xml" href="${meta.lang === 'en' ? '/feed.xml' : '/it/feed.xml'}">
${FONT_PRELOADS.map(
  (f) => html`<link rel="preload" href="${f}" as="font" type="font/woff2" crossorigin>
`,
)}${assets.css.map(
    (c) => html`<link rel="stylesheet" href="${c}">
`,
  )}<script>${raw(THEME_BOOT)}</script>
<script type="module" src="${assets.entry}"></script>
${meta.kind === 'home' ? html`<script type="application/ld+json">${raw(person(meta))}</script>` : ''}${meta.article ? html`<script type="application/ld+json">${raw(posting(meta, meta.article))}</script>` : ''}`;
}
