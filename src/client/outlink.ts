/**
 * Links only a person can follow. The page carries the address encoded and points inside itself;
 * when someone hovers, focuses or taps the link, the real address takes its place. Crawlers, which
 * never reach for a link, only ever see the inside one.
 */
const KEY = 'drift';

/** Reversed, mixed with a short key, hex: no part of the address survives in the page. */
export function encodeOut(url: string): string {
  return [...url]
    .reverse()
    .map((c, i) => (c.charCodeAt(0) ^ KEY.charCodeAt(i % KEY.length)).toString(16).padStart(2, '0'))
    .join('');
}

function decodeOut(code: string): string {
  const chars: string[] = [];
  for (let i = 0; i < code.length; i += 2)
    chars.push(
      String.fromCharCode(
        parseInt(code.slice(i, i + 2), 16) ^ KEY.charCodeAt((i / 2) % KEY.length),
      ),
    );
  return chars.reverse().join('');
}

export function initOutLinks(doc: Document): void {
  for (const a of doc.querySelectorAll<HTMLAnchorElement>('a[data-out]')) {
    const reach = () => {
      const code = a.dataset.out;
      if (!code) return;
      a.href = decodeOut(code);
      a.rel = 'noopener nofollow';
      a.target = '_blank';
      delete a.dataset.out;
    };
    for (const type of ['pointerenter', 'focus', 'touchstart'])
      a.addEventListener(type, reach, { once: true });
  }
}
