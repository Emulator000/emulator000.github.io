import { SITE } from './site.ts';

/**
 * Addresses of the old site (Jekyll, /blog/:year/:month/:day/:title) and where each lives now.
 * Posts about projects that are no longer on the site lead to the writing index in their
 * language. GitHub Pages has no server redirects, so each gets a small page that moves on.
 */
export const OLD_ADDRESSES: readonly { from: string; to: string }[] = [
  { from: '/blog', to: '/writing/' },
  {
    from: '/blog/2019/05/29/common-problems-faced-by-php-developers-in-consuming-an-ampq-message',
    to: '/writing/php-amqp-consumers/',
  },
  { from: '/blog/2020/09/28/how-to-cache-structs-in-rust', to: '/writing/cache-structs-in-rust/' },
  {
    from: '/blog/2020/09/29/pdf-manipulation-with-rust-and-considerations',
    to: '/writing/pdf-manipulation-with-rust/',
  },
  { from: '/blog/2020/10/29/cwd-a-new-document-format', to: '/writing/cwd-a-new-document-format/' },
  {
    from: '/blog/2021/08/16/crystalsoft-winrefine-source-code-becomes-public',
    to: '/writing/winrefine-source-code/',
  },
  {
    from: '/blog/2022/09/22/la-separazione-di-un-monolite',
    to: '/it/scritti/la-separazione-di-un-monolite/',
  },
  {
    from: '/blog/2022/09/25/paybord-a-new-personal-project-for-a-free-and-detailed-page-for-digital-payments',
    to: '/writing/',
  },
  {
    from: '/blog/2023/05/20/articify-an-ai-creative-bot-powered-by-stable-diffusion',
    to: '/writing/',
  },
  { from: '/blog/2023/09/04/ai-chat-an-upcoming-new-project', to: '/writing/' },
  { from: '/blog/2023/09/04/ai-chat-nuovo-progetto-in-cantiere', to: '/it/scritti/' },
];

function page(to: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Moved</title>
<meta name="robots" content="noindex">
<link rel="canonical" href="${SITE.origin}${to}">
<meta http-equiv="refresh" content="0; url=${to}">
<script>location.replace('${to}' + location.hash)</script>
</head>
<body><p>This page has moved: <a href="${to}">${SITE.origin}${to}</a>.</p></body>
</html>
`;
}

/**
 * The redirect pages, by the path they are written to. Each old address is answered as it was
 * (GitHub Pages serves name.html for /name) and with a trailing slash (name/index.html).
 */
export function redirectFiles(): Map<string, string> {
  const files = new Map<string, string>();
  for (const { from, to } of OLD_ADDRESSES) {
    const path = from.replace(/^\//, '');
    files.set(`${path}.html`, page(to));
    files.set(`${path}/index.html`, page(to));
  }
  return files;
}
