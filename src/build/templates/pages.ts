import type { Content } from '../../content/types.ts';
import type { PageMeta } from '../head.ts';
import { type SafeHtml, html, raw } from '../html.ts';
import { translator } from '../i18n.ts';
import { icon } from '../icons.ts';
import { postPath, sectionPath } from '../site.ts';
import { shellData } from './home.ts';
import {
  builtOn,
  earlierList,
  featuredProject,
  footer,
  nav,
  postsFor,
  postsList,
  projectsBy,
  workList,
} from './parts.ts';

export function projectsPage(content: Content, meta: PageMeta): SafeHtml {
  const lang = meta.lang;
  const say = translator(content, lang);
  const numen = projectsBy(content, 'featured')[0];
  return html`${nav(content, meta, 'projects')}
<main id="main" class="wrap">
<section class="page-head"><h1>${say('projects.title')}</h1></section>
${
  numen
    ? featuredProject(
        numen,
        content.roles.find((r) => r.featured),
        lang,
        say,
        2,
      )
    : ''
}
<h2 class="subhead">${say('projects.now')}</h2>
${workList(projectsBy(content, 'now'), lang)}
<h2 class="subhead">${say('projects.earlier')}</h2>
${earlierList(projectsBy(content, 'earlier'), lang)}
</main>
${footer(content, lang, builtOn(lang))}`;
}

export function writingPage(content: Content, meta: PageMeta): SafeHtml {
  const lang = meta.lang;
  const say = translator(content, lang);
  return html`${nav(content, meta, 'writing')}
<main id="main" class="wrap">
<section class="page-head"><h1>${say('writing.title')}</h1><p class="intro">${say('writing.description')}</p></section>
${postsList(postsFor(content, lang))}
</main>
${footer(content, lang, builtOn(lang))}`;
}

export function postPage(content: Content, meta: PageMeta): SafeHtml {
  const lang = meta.lang;
  const say = translator(content, lang);
  const post = content.posts.find((p) => p.lang === lang && postPath(lang, p.slug) === meta.path);
  if (!post) throw new Error(`no post for ${meta.path}`);
  return html`${nav(content, meta, 'writing')}
<main id="main" class="wrap">
<article class="prose">
<header><time datetime="${post.date}">${post.date}</time><h1>${post.title}</h1></header>
<div class="body">${raw(post.html)}</div>
<a class="back" href="${sectionPath(lang, 'writing')}">${icon('arrow-left')}${say('post.back')}</a>
</article>
</main>
${footer(content, lang, builtOn(lang))}`;
}

/**
 * The 404's own layout, carried in the page rather than in the stylesheet every page loads:
 * today's desk straight on, the error on its screen, the page's colours around it.
 */
const LOST_CSS =
  '.lost{--story-bg:var(--bg);--story-ink:var(--ink);--story-muted:var(--muted);--story-accent:var(--moss)}' +
  '.lost .stage{position:relative;z-index:0;height:clamp(18rem,62svh,42rem);min-height:0;margin:0;background:var(--sunk)}' +
  '.lost-text{padding-top:var(--s-6)}' +
  '@media (max-width:640px){.lost .stage{height:auto;aspect-ratio:4/3}}';

export function notFoundPage(content: Content, meta: PageMeta): SafeHtml {
  const en = translator(content, 'en');
  const it = translator(content, 'it');
  // Today's desk, straight on, the error for this address on its screen; a picture of the same
  // view where the room cannot run.
  return html`${nav(content, meta, null)}
<main id="main">
<style>${raw(LOST_CSS)}</style>
<section class="lost">
<script type="application/json" id="shell-data">${raw(shellData(content, 'en', true))}</script>
<div class="stage" id="room" data-screen="404" data-label-full="${en('room.full')}" data-label-close="${en('room.close')}"><img class="still" src="/images/room/404.webp" srcset="/images/room/404-640.webp 640w, /images/room/404.webp 1600w" sizes="100vw" width="1600" height="631" alt="" fetchpriority="high"></div>
<div class="wrap">
<article class="prose lost-text">
<header><h1>${en('notfound.title')}</h1></header>
<div class="body"><p>${en('notfound.body')}</p><p><a href="/">${en('notfound.home')}</a></p>
<p lang="it">${it('notfound.body')} <a href="/it/">${it('notfound.home')}</a>.</p></div>
</article>
</div>
</section>
</main>
${footer(content, 'en', builtOn('en'))}`;
}
