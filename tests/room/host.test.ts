import { describe, expect, test } from 'vitest';
import { bestHost } from '../../src/room/host.ts';

describe('which chapter the live room sits in on phones', () => {
  const box = (top: number, height = 300) => ({ top, bottom: top + height });

  test('the box most on screen gets the room', () => {
    expect(bestHost([box(-250), box(400), box(1400)], 800)).toBe(1);
    expect(bestHost([box(-100), box(650)], 800)).toBe(0);
  });

  test('with no box on screen the room goes back to its band', () => {
    expect(bestHost([box(-900), box(1000)], 800)).toBe(-1);
    expect(bestHost([], 800)).toBe(-1);
  });
});
