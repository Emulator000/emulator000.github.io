import type { Content, Lang, Post } from '../content/types.ts';
import { type Assets, type PageMeta } from './head.ts';
import type { SafeHtml } from './html.ts';
import { translator } from './i18n.ts';
import { otherLang, postPath, sectionPath } from './site.ts';
import { layout } from './templates/layout.ts';
import { homePage } from './templates/home.ts';
import { notFoundPage, postPage, projectsPage, writingPage } from './templates/pages.ts';
import { systemPage } from './templates/system.ts';

export interface Route {
  path: string;
  lang: Lang;
  meta: PageMeta;
  render(content: Content, assets: Assets): string;
}

export type PageBody = (content: Content, meta: PageMeta) => SafeHtml;

/** Bodies are filled in by the page templates; until then each page renders its title. */
export const bodies: Record<
  'home' | 'projects' | 'writing' | 'post' | 'notfound' | 'system',
  PageBody
> = {
  home: homePage,
  projects: projectsPage,
  writing: writingPage,
  post: postPage,
  notfound: notFoundPage,
  system: systemPage,
};

function route(meta: PageMeta, body: () => PageBody): Route {
  return {
    path: meta.path,
    lang: meta.lang,
    meta,
    render: (content, assets) => layout(meta, body()(content, meta), assets, content),
  };
}

function twinOf(post: Post, posts: Post[]): string {
  const other = otherLang(post.lang);
  const twin = posts.find(
    (p) => p.lang === other && (p.slug === post.translationOf || p.translationOf === post.slug),
  );
  return twin ? postPath(other, twin.slug) : sectionPath(other, 'writing');
}

export function routes(content: Content): Route[] {
  const list: Route[] = [];
  for (const lang of ['en', 'it'] as const) {
    const say = translator(content, lang);
    const other = otherLang(lang);
    const og = `/images/og/${lang}.png`;
    list.push(
      route(
        {
          lang,
          kind: 'home',
          path: sectionPath(lang, 'home'),
          alternate: sectionPath(other, 'home'),
          title: say('home.pageTitle'),
          description: say('home.description'),
          ogImage: og,
        },
        () => bodies.home,
      ),
      route(
        {
          lang,
          kind: 'page',
          path: sectionPath(lang, 'projects'),
          alternate: sectionPath(other, 'projects'),
          title: `${say('projects.title')} – ${say('site.name')}`,
          description: say('projects.description'),
          ogImage: og,
        },
        () => bodies.projects,
      ),
      route(
        {
          lang,
          kind: 'page',
          path: sectionPath(lang, 'writing'),
          alternate: sectionPath(other, 'writing'),
          title: `${say('writing.title')} – ${say('site.name')}`,
          description: say('writing.description'),
          ogImage: og,
        },
        () => bodies.writing,
      ),
    );
    for (const post of content.posts.filter((p) => p.lang === lang)) {
      list.push(
        route(
          {
            lang,
            kind: 'post',
            path: postPath(lang, post.slug),
            alternate: twinOf(post, content.posts),
            title: `${post.title} – ${say('site.name')}`,
            description: post.description,
            ogImage: og,
            article: { headline: post.title, published: post.date },
          },
          () => bodies.post,
        ),
      );
    }
  }
  const say = translator(content, 'en');
  list.push(
    route(
      {
        lang: 'en',
        kind: 'page',
        path: '/404.html',
        alternate: '/404.html',
        title: `${say('notfound.title')} – ${say('site.name')}`,
        description: say('notfound.body'),
        ogImage: '/images/og/en.png',
        noindex: true,
      },
      () => bodies.notfound,
    ),
    route(
      {
        lang: 'en',
        kind: 'page',
        path: '/system/',
        alternate: '/system/',
        title: `${say('system.title')} – ${say('site.name')}`,
        description: say('system.title'),
        ogImage: '/images/og/en.png',
        noindex: true,
      },
      () => bodies.system,
    ),
  );
  return list;
}
