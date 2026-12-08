import { Marked } from 'marked';
import { parse as parseYaml } from 'yaml';
import { chartHtml, flowHtml } from './figures.ts';

export function slugify(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/<[^>]*>/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const marked = new Marked({
  gfm: true,
  renderer: {
    heading({ tokens, depth }) {
      const inner = this.parser.parseInline(tokens);
      return `<h${depth} id="${slugify(inner)}">${inner}</h${depth}>\n`;
    },
    code({ text, lang }) {
      if (lang === 'chart') return chartHtml(text);
      if (lang === 'flow') return flowHtml(text);
      return false;
    },
    link({ href, title, tokens }) {
      const inner = this.parser.parseInline(tokens);
      const external = /^https?:\/\//.test(href);
      const titleAttr = title ? ` title="${title}"` : '';
      return `<a href="${href}"${titleAttr}${external ? ' rel="noopener"' : ''}>${inner}</a>`;
    },
  },
});

const FRONT_MATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;

export function parseMarkdown(source: string): { data: Record<string, unknown>; html: string } {
  const match = FRONT_MATTER.exec(source);
  const data = match ? ((parseYaml(match[1] ?? '') as Record<string, unknown> | null) ?? {}) : {};
  const body = match ? source.slice(match[0].length) : source;
  return { data, html: marked.parse(body, { async: false }) };
}
