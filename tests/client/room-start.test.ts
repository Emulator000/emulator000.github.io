import { describe, expect, test } from 'vitest';
import { startsAtOnce } from '../../src/client/room-start.ts';

describe('when the room starts loading', () => {
  const top = { scrollY: 0, covered: true, search: '', hash: '' };

  test('not at the top of the home page, where the intro panel covers it: the first scroll starts it', () => {
    expect(startsAtOnce(top)).toBe(false);
  });

  test('at once where it can already be seen', () => {
    // A refresh partway down, or a link to a chapter.
    expect(startsAtOnce({ ...top, scrollY: 1200 })).toBe(true);
    expect(startsAtOnce({ ...top, hash: '#y2017' })).toBe(true);
    // The 404, where no panel covers it.
    expect(startsAtOnce({ ...top, covered: false })).toBe(true);
  });

  test('at once for a still render or a test session', () => {
    expect(startsAtOnce({ ...top, search: '?still=2026' })).toBe(true);
    expect(startsAtOnce({ ...top, search: '?debug' })).toBe(true);
    expect(startsAtOnce({ ...top, search: '?debugger' })).toBe(false);
  });
});
