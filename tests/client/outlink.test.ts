// @vitest-environment jsdom
import { describe, expect, test } from 'vitest';
import { encodeOut, initOutLinks } from '../../src/client/outlink.ts';

describe('links only a person can follow', () => {
  test('the page carries an encoded address, never the address itself', () => {
    const url = 'https://open.spotify.com/artist/abcDEF123';
    const code = encodeOut(url);
    expect(code).not.toContain('spotify');
    expect(code).not.toContain('abcDEF123');
  });

  test('the link points inside the page until a person reaches for it', () => {
    const url = 'https://open.spotify.com/artist/abcDEF123';
    document.body.innerHTML = `<a class="out" href="#music" data-out="${encodeOut(url)}">x</a>`;
    initOutLinks(document);
    const a = document.querySelector('a')!;
    expect(a.getAttribute('href')).toBe('#music');
    a.dispatchEvent(new Event('pointerenter'));
    expect(a.getAttribute('href')).toBe(url);
    expect(a.getAttribute('rel')).toBe('noopener nofollow');
    expect(a.getAttribute('target')).toBe('_blank');
  });

  test('keyboard focus is a person reaching for it too', () => {
    document.body.innerHTML = `<a class="out" href="#music" data-out="${encodeOut('https://example.org/a')}">x</a>`;
    initOutLinks(document);
    const a = document.querySelector('a')!;
    a.dispatchEvent(new Event('focus'));
    expect(a.getAttribute('href')).toBe('https://example.org/a');
  });
});
