import { type Content, type Lang, type Post, nameIn } from '../content/types.ts';
import { escapeHtml } from './html.ts';
import { translator } from './i18n.ts';
import type { Route } from './routes.ts';
import { SITE, absolute, postPath, sectionPath } from './site.ts';

const xml = (s: string) => escapeHtml(s);

export function rss(posts: Post[], lang: Lang): string {
  const items = posts
    .filter((p) => p.lang === lang)
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((p) => {
      const url = absolute(postPath(lang, p.slug));
      return `<item><title>${xml(p.title)}</title><link>${url}</link><guid>${url}</guid><pubDate>${new Date(`${p.date}T09:00:00Z`).toUTCString()}</pubDate><description>${xml(p.description)}</description></item>`;
    });
  return `<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0"><channel><title>${xml(SITE.name)}</title><link>${absolute(sectionPath(lang, 'writing'))}</link><description>${xml(SITE.name)}</description><language>${lang}</language>
${items.join('\n')}
</channel></rss>
`;
}

export function sitemap(list: Route[]): string {
  const urls = list
    .filter((r) => !r.meta.noindex)
    .map(
      (r) =>
        `<url><loc>${absolute(r.path)}</loc><xhtml:link rel="alternate" hreflang="${r.lang}" href="${absolute(r.path)}"/><xhtml:link rel="alternate" hreflang="${r.lang === 'en' ? 'it' : 'en'}" href="${absolute(r.meta.alternate)}"/></url>`,
    );
  return `<?xml version="1.0" encoding="utf-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join('\n')}
</urlset>
`;
}

export function robots(): string {
  return `User-agent: *\nAllow: /\n\nSitemap: ${absolute('/sitemap.xml')}\n`;
}

function plain(htmlText: string): string {
  return htmlText
    .replace(/<\/(p|h[1-6]|li|pre|blockquote)>/g, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function projectOrder(content: Content) {
  const rank = { featured: 0, now: 1, earlier: 2 } as const;
  return [...content.projects].sort((a, b) => rank[a.status] - rank[b.status]);
}

export function llmsTxt(content: Content): string {
  const say = translator(content, 'en');
  const lines = [`# ${SITE.name}`, '', `> ${say('home.description')}`, ''];
  lines.push(
    'The site is in English and Italian (/it/). The story on the home page runs from 2005 to today.',
    '',
  );
  lines.push('## Projects', '');
  for (const p of projectOrder(content)) {
    const name = nameIn(p.name, 'en');
    lines.push(`- ${p.url ? `[${name}](${p.url})` : name}: ${p.summary.en}`);
  }
  lines.push('', '## Writing', '');
  for (const post of content.posts.filter((p) => p.lang === 'en')) {
    lines.push(`- [${post.title}](${absolute(postPath('en', post.slug))}): ${post.description}`);
  }
  lines.push(
    '',
    '## Elsewhere',
    '',
    `- [GitHub](${SITE.github})`,
    `- [LinkedIn](${SITE.linkedin})`,
    '',
    '## Optional',
    '',
    `- [Full text](${absolute('/llms-full.txt')}): the story, the projects and the writing as plain text`,
    '',
  );
  return lines.join('\n');
}

export function llmsFull(content: Content): string {
  const out = [llmsTxt(content), '# Story', ''];
  for (const c of content.chapters.filter((c) => c.lang === 'en')) {
    out.push(`## ${c.title} (${c.years}, ${c.place})`, '', plain(c.html), '');
  }
  out.push('# Writing', '');
  for (const p of content.posts.filter((p) => p.lang === 'en')) {
    out.push(`## ${p.title} (${p.date})`, '', plain(p.html), '');
  }
  return out.join('\n');
}
