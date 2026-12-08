import type { Content } from '../../content/types.ts';
import { drawnDefs } from '../drawn.ts';
import { type Assets, type PageMeta, head } from '../head.ts';
import { type SafeHtml, attr, html } from '../html.ts';

/** The whole document around a page's body. Nav and footer come from Task 10's parts. */
export function layout(meta: PageMeta, body: SafeHtml, assets: Assets, _content: Content): string {
  return `<!doctype html>\n${
    html`<html lang="${meta.lang}">
<head>
${head(meta, assets)}
</head>
<body${attr('class', meta.kind === 'home' ? 'home-page' : undefined)}>
<a class="skip" href="#main">Skip to content</a>
${drawnDefs(body.value)}
${body}
</body>
</html>`.value
  }\n`;
}
