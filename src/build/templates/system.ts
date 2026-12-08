import type { Content } from '../../content/types.ts';
import type { PageMeta } from '../head.ts';
import { type SafeHtml, html } from '../html.ts';
import { translator } from '../i18n.ts';
import { ICON_NAMES, icon } from '../icons.ts';
import {
  earlierList,
  featuredProject,
  nav,
  pathList,
  postsList,
  projectsBy,
  workList,
} from './parts.ts';

const SWATCHES: [string, string, string][] = [
  ['Paper', '#F6F5F2', 'page background, light'],
  ['Surface', '#FDFCFA', 'frames and cards'],
  ['Ink', '#22252A', 'text on paper'],
  ['Moss', '#2E6A4F', 'links, markers'],
  ['Lamp', '#D4861C', 'light, highlights'],
  ['Night', '#1D1C22', 'page background, dark'],
  ['Night ink', '#ECEBE7', 'text on night'],
  ['Night moss', '#8CC6A7', 'links on night'],
  ['Night lamp', '#F0B055', 'highlights on night'],
];

const SCALE: [string, string, string][] = [
  ['Name, Besley 500', 'var(--step-5)', 'Dario Cancelliere'],
  ['Section, Besley 600', 'var(--step-3)', 'Projects'],
  ['Chapter, Besley 600', 'var(--step-2)', 'Rain, Magento, and a lot of PHP'],
  ['Lede, Lexend', 'var(--step-1)', 'I write software. I started in 2005.'],
  [
    'Body, Lexend',
    'var(--step-0)',
    'Two years of agency work in Dublin, and an import script that had to push three hundred thousand products through a shop that didn’t want them.',
  ],
  ['Note, Lexend', 'var(--step--1)', 'A note in the margin.'],
];

/** Every token and component on one page, with real content, for checking the design. Not indexed. */
export function systemPage(content: Content, meta: PageMeta): SafeHtml {
  const say = translator(content, 'en');
  const featured = projectsBy(content, 'featured')[0];
  return html`${nav(content, meta, null)}
<main class="wrap system">
<section class="page-head"><h1>${say('system.title')}</h1><p class="intro">Tokens and components, with the site’s real content.</p></section>
<section class="section"><div class="section-head"><h2>Colour</h2></div>
<ul class="swatches">${SWATCHES.map(([name, hex, use]) => html`<li><span style="background:${hex}"></span><b>${name}</b> <code>${hex}</code><br>${use}</li>`)}</ul></section>
<section class="section"><div class="section-head"><h2>Type</h2></div>
<dl class="scale">${SCALE.map(([label, size, sample]) => html`<dt>${label}</dt><dd style="font-size:${size}"${label.startsWith('Name') || label.startsWith('Section') || label.startsWith('Chapter') ? html` class="display"` : ''}>${sample}</dd>`)}</dl></section>
<section class="section"><div class="section-head"><h2>Projects</h2></div>
${
  featured
    ? featuredProject(
        featured,
        content.roles.find((r) => r.featured),
        'en',
        say,
      )
    : ''
}
${workList(projectsBy(content, 'now'), 'en')}
<h3 class="subhead">Earlier</h3>${earlierList(projectsBy(content, 'earlier'), 'en')}</section>
<section class="section"><div class="section-head"><h2>Path</h2></div>${pathList(content.roles, 'en', 'Italian unicorn')}</section>
<section class="section"><div class="section-head"><h2>Writing</h2></div>${postsList(content.posts.filter((p) => p.lang === 'en'))}</section>
<section class="section"><div class="section-head"><h2>Icons</h2></div><p class="prose-sample">A 24 grid, a 1.5 stroke, round ends, the colour of the text around them. They never carry meaning alone: the link or button they sit in is named by its text or label.</p>
<ul class="icon-set">${ICON_NAMES.map((name) => html`<li>${icon(name)}<code>${name}</code></li>`)}</ul></section>
<section class="section"><div class="section-head"><h2>Links and focus</h2></div><p class="prose-sample">Links are <a href="#">underlined text</a> that turn moss on hover. Focus is a visible moss ring. The theme and language switches are round icon buttons in the nav.</p></section>
</main>`;
}
