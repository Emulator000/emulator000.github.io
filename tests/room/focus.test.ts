import { describe, expect, test } from 'vitest';
import { routeKey } from '../../src/room/focus.ts';

const key = (
  k: string,
  mods: Partial<{ ctrlKey: boolean; metaKey: boolean; altKey: boolean }> = {},
) => ({
  key: k,
  code: k.length === 1 ? `Key${k.toUpperCase()}` : k,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  ...mods,
});

describe('routeKey', () => {
  test('with nothing focused every key belongs to the page', () => {
    for (const k of ['a', 'Escape', 'Tab', ' ', 'Enter'])
      expect(routeKey('page', key(k))).toBe('page');
  });

  test('typing goes to the screen, notes go to the synth', () => {
    expect(routeKey('screen', key('a'))).toBe('type');
    expect(routeKey('screen', key(' '))).toBe('type');
    expect(routeKey('screen', key('Backspace'))).toBe('type');
    expect(routeKey('synth', key('z'))).toBe('note');
    expect(routeKey('synth', key('ArrowLeft'))).toBe('note');
  });

  test('shortcuts always stay with the browser', () => {
    expect(routeKey('screen', key('l', { ctrlKey: true }))).toBe('page');
    expect(routeKey('screen', key('r', { metaKey: true }))).toBe('page');
    expect(routeKey('synth', key('x', { altKey: true }))).toBe('page');
  });

  test('Escape and Tab give the keyboard back', () => {
    expect(routeKey('screen', key('Escape'))).toBe('release');
    expect(routeKey('synth', key('Escape'))).toBe('release');
    expect(routeKey('screen', key('Tab'))).toBe('release');
    expect(routeKey('synth', key('Tab'))).toBe('release');
  });
});
