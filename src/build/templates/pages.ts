import type { Content } from '../../content/types.ts';
import type { PageMeta } from '../head.ts';
import { type SafeHtml, html, raw } from '../html.ts';
import { translator } from '../i18n.ts';
import { icon } from '../icons.ts';
import { postPath, sectionPath } from '../site.ts';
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

export function notFoundPage(content: Content, meta: PageMeta): SafeHtml {
  const en = translator(content, 'en');
  const it = translator(content, 'it');
  return html`${nav(content, meta, null)}
<main id="main" class="wrap">
<article class="prose">
<header><h1>${en('notfound.title')}</h1></header>
<div class="body"><p>${en('notfound.body')}</p><p><a href="/">${en('notfound.home')}</a></p>
<p lang="it">${it('notfound.body')} <a href="/it/">${it('notfound.home')}</a>.</p></div>
</article>
</main>
${footer(content, 'en', builtOn('en'))}`;
}
