import { createHash } from 'node:crypto';
import { DRAWN, type DrawnKey, OUT } from '../content/drawn.ts';
import { type SafeHtml, raw } from './html.ts';

/** Names drawn on the first screen: their outlines travel in the page, so they show at once. */
const IN_PAGE: readonly DrawnKey[] = ['m1'];

/**
 * Every other name's outline lives in one small file, fetched once and cached for every page.
 * Its name carries a hash of its content, so a changed drawing is never served stale.
 */
export const NAMES = (() => {
  const keys = (Object.keys(DRAWN) as DrawnKey[]).filter((k) => !IN_PAGE.includes(k));
  const body = `<svg xmlns="http://www.w3.org/2000/svg"><defs>${keys
    .map((k) => `<path id="dn-${k}" d="${DRAWN[k].d}"/>`)
    .join('')}</defs></svg>`;
  const hash = createHash('sha256').update(body).digest('hex').slice(0, 8);
  return { path: `/media/n-${hash}.svg`, body };
})();

/**
 * A name drawn as letter outlines. Inline ones sit on the text's baseline at its size. The
 * outline itself is defined once per page (see `drawnDefs`) and referenced here.
 */
export function drawn(key: DrawnKey, kind: 'inline' | 'mark' = 'inline'): SafeHtml {
  const s = DRAWN[key];
  const width = kind === 'inline' ? ` style="width:${((s.w / s.h) * 1.25).toFixed(3)}em"` : '';
  return raw(
    `<svg class="drawn ${kind}" viewBox="${s.x} ${s.y} ${s.w} ${s.h}"${width} fill="currentColor" aria-hidden="true" focusable="false"><use href="${IN_PAGE.includes(key) ? '' : NAMES.path}#dn-${key}"/></svg>`,
  );
}

/** The drawn names that are the music name: they link to its Spotify page, for people only. */
const ARTIST: readonly DrawnKey[] = ['m1', 'm4'];

/** A drawn name, linked to Spotify for people (see the page script) and to the music section in the page. */
export function artistLink(inner: SafeHtml, className = 'alias'): SafeHtml {
  return raw(
    `<a class="${className}" href="#music" data-out="${OUT.spotify}" aria-label="Spotify">${String(inner)}</a>`,
  );
}

/** The outlines of the drawn names a page uses, once each, for `drawn` to refer to. */
export function drawnDefs(page: string): SafeHtml {
  const keys = [...new Set([...page.matchAll(/href="#dn-(m\d+)"/g)].map((m) => m[1] as DrawnKey))];
  if (keys.length === 0) return raw('');
  return raw(
    `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>${keys
      .map((k) => `<path id="dn-${k}" d="${DRAWN[k].d}"/>`)
      .join('')}</defs></svg>`,
  );
}

/**
 * Rendered HTML with `{{m1}}`-style placeholders turned into drawn names. A name and the
 * punctuation right after it stay on one line, like a word and its comma.
 */
export function withDrawn(htmlText: string): SafeHtml {
  return raw(
    htmlText.replace(/\{\{(m\d+)\}\}([.,;:!?)]?)/g, (_, key: string, mark: string) => {
      if (!(key in DRAWN)) throw new Error(`no drawn name ${key}`);
      const shape = drawn(key as DrawnKey);
      const name = ARTIST.includes(key as DrawnKey) ? artistLink(shape, 'alias-link') : shape;
      return `<span class="nowrap">${String(name)}${mark}</span>`;
    }),
  );
}
