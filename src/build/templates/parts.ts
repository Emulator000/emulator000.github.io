import {
  ERA_IDS,
  type Content,
  type Lang,
  type Post,
  type Project,
  type Role,
  nameIn,
} from '../../content/types.ts';
import type { PageMeta } from '../head.ts';
import { type SafeHtml, attr, html, raw } from '../html.ts';
import { type Say, translator } from '../i18n.ts';
import { icon } from '../icons.ts';
import { chips, stackChips } from './tech.ts';
import { SITE, postPath, sectionPath } from '../site.ts';

export const EMAIL = { user: 'dario.cancelliere', domain: 'gmail.com' } as const;

const reverse = (s: string) => [...s].reverse().join('');

/** The address in the page as entities, put together into a link by the client script. */
export function emailLink(): SafeHtml {
  const shown = `${EMAIL.user} [at] ${EMAIL.domain}`
    .split('')
    .map((c) => `&#${c.charCodeAt(0)};`)
    .join('');
  return html`<a class="email" href="#contact" data-u="${reverse(EMAIL.user)}" data-d="${reverse(EMAIL.domain)}">${raw(shown)}</a>`;
}

export function nav(
  content: Content,
  meta: PageMeta,
  section: 'home' | 'projects' | 'writing' | null,
): SafeHtml {
  const say = translator(content, meta.lang);
  const home = sectionPath(meta.lang, 'home');
  const current = (s: typeof section) => attr('aria-current', section === s ? 'page' : undefined);
  // On the home page the nav sits on the story's first chapter, today's desk, and takes its colours.
  const era = meta.kind === 'home' ? html` data-era="${ERA_IDS[ERA_IDS.length - 1]}"` : '';
  return html`<header class="nav${meta.kind === 'home' ? '' : ' wrap'}"${era}>
<a class="home" href="${home}">${say('site.name')}</a>
<button class="menu" type="button" aria-expanded="false" aria-controls="menu" aria-label="${say('nav.menu')}">${icon('menu')}${icon('close')}</button>
<ul id="menu">
<li class="hide-medium"><a href="${home}#story"${current('home')}>${say('nav.story')}</a></li>
<li><a href="${sectionPath(meta.lang, 'projects')}"${current('projects')}>${say('nav.projects')}</a></li>
<li class="hide-medium"><a href="${home}#music">${say('nav.music')}</a></li>
<li class="hide-small"><a href="${home}#experience">${say('nav.experience')}</a></li>
<li class="hide-tiny"><a href="${sectionPath(meta.lang, 'writing')}"${current('writing')}>${say('nav.writing')}</a></li>
<li><a href="#contact">${say('nav.contact')}</a></li>
<li><a class="lang" href="${meta.alternate}" hreflang="${meta.lang === 'en' ? 'it' : 'en'}" lang="${meta.lang === 'en' ? 'it' : 'en'}" aria-label="${say('nav.lang.label')}">${icon('globe')}<span>${say('nav.lang')}</span></a></li>
<li><button class="theme" type="button" hidden aria-label="${say('theme.label')}" data-dark="${say('theme.toDark')}" data-light="${say('theme.toLight')}">${icon('moon')}${icon('sun')}</button></li>
</ul>
</header>`;
}

export function footer(content: Content, lang: Lang, builtAt: string): SafeHtml {
  const say = translator(content, lang);
  return html`<footer class="footer wrap" id="contact">
<p class="write">${icon('mail')}<span>${say('footer.write')} ${emailLink()}.</span></p>
<div class="small">
<ul>
<li><a href="${SITE.github}" rel="me">${icon('github')}GitHub</a></li>
<li><a href="${SITE.linkedin}" rel="me">${icon('linkedin')}LinkedIn</a></li>
<li><a href="${lang === 'en' ? '/feed.xml' : '/it/feed.xml'}">${icon('rss')}${say('footer.rss')}</a></li>
</ul>
<span>${say('footer.updated')}: ${builtAt}.</span>
</div>
<p class="credit">${say('footer.piano')}</p>
</footer>`;
}

/** A project's own page, whole and at its own proportions, sharp on high-density screens. */
function preview(base: string, alt: string, sizes: string, eager = false): SafeHtml {
  return html`<img src="${base}-800.webp" srcset="${base}-800.webp 800w, ${base}-1600.webp 1600w" sizes="${sizes}" alt="${alt}"${eager ? '' : raw(' loading="lazy"')} width="1600" height="1000">`;
}

export function featuredProject(
  project: Project,
  role: Role | undefined,
  lang: Lang,
  say: Say,
  level: 2 | 3 = 3,
): SafeHtml {
  return html`<article class="featured">
<div>
<div class="who">${project.logo ? html`<img src="${project.logo}" alt="" width="48" height="48">` : ''}<div>${raw(`<h${level}>`)}${nameIn(project.name, lang)}${raw(`</h${level}>`)}${role ? html`<div class="role">${role.title[lang]}, ${say('path.now')}</div>` : ''}</div></div>
<p>${project.summary[lang]}</p>
${project.url ? html`<a class="go" href="${project.url}">${project.url.replace(/^https?:\/\//, '').replace(/\/$/, '')}</a>` : ''}
</div>
${project.preview ? html`<div class="shot">${preview(project.preview, nameIn(project.name, lang), '(max-width: 900px) 100vw, 40rem')}</div>` : ''}
</article>`;
}

export function workList(projects: Project[], lang: Lang): SafeHtml {
  return html`<ul class="work">${projects.map(
    (p) => html`<li>
<div class="thumb">${p.preview ? preview(p.preview, '', '(max-width: 640px) 100vw, 16rem') : ''}</div>
<h3>${p.url ? html`<a href="${p.url}">${nameIn(p.name, lang)}</a>` : nameIn(p.name, lang)}</h3>
<p>${p.summary[lang]}</p>
<div class="meta"><span class="years">${p.years}</span>${p.stack.length ? chips(stackChips(p.stack), lang) : ''}</div>
</li>`,
  )}</ul>`;
}

export function earlierList(projects: Project[], lang: Lang): SafeHtml {
  return html`<ul class="earlier">${projects.map(
    (p) =>
      html`<li><span class="years">${p.years}</span><span><b>${nameIn(p.name, lang)}</b>, ${p.summary[lang]}</span></li>`,
  )}</ul>`;
}

function years(role: Role, lang: Lang): string {
  const from = role.from.slice(0, 4);
  const to = role.to?.slice(0, 4);
  if (!to) return from;
  if (to === from) return from;
  return lang === 'en' ? `${from}–${to}` : `${from}–${to}`;
}

export function pathList(roles: Role[], lang: Lang, unicorn: string): SafeHtml {
  return html`<ol class="path">${roles.map(
    (r) => html`<li${attr('class', r.featured ? 'now' : undefined)}>
${r.logo ? html`<img class="node" src="${r.logo}" alt="" width="44" height="44">` : html`<span class="node dot"></span>`}
<time>${years(r, lang)}</time>
<div class="what"><h3>${r.url ? html`<a href="${r.url}">${nameIn(r.company, lang)}</a>` : nameIn(r.company, lang)}${r.unicorn ? html` <span class="unicorn">${unicorn}</span>` : ''} <span>${r.title[lang]}, ${r.place[lang]}</span></h3><p>${r.summary[lang]}</p></div>
</li>`,
  )}</ol>`;
}

export function postsList(posts: Post[]): SafeHtml {
  return html`<ul class="posts">${posts.map(
    (p) =>
      html`<li><time datetime="${p.date}">${p.date}</time><a href="${postPath(p.lang, p.slug)}"${p.lang === 'it' ? html` lang="it"` : ''}>${p.title}</a><span class="lang">${p.lang.toUpperCase()}</span></li>`,
  )}</ul>`;
}

/** A language's posts, plus the other language's posts that have no translation into it. */
export function postsFor(content: Content, lang: Lang): Post[] {
  const own = content.posts.filter((p) => p.lang === lang);
  const translated = new Set(own.flatMap((p) => (p.translationOf ? [p.translationOf] : [])));
  const others = content.posts.filter(
    (p) =>
      p.lang !== lang && !translated.has(p.slug) && !own.some((o) => p.translationOf === o.slug),
  );
  return [...own, ...others].sort((a, b) => b.date.localeCompare(a.date));
}

export function builtOn(lang: Lang, date = new Date()): string {
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'it-IT', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function projectsBy(content: Content, status: Project['status']): Project[] {
  return content.projects.filter((p) => p.status === status);
}
