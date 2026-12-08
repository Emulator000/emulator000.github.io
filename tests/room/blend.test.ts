import { describe, expect, test } from 'vitest';
import { READING_ORDER, blendAt } from '../../src/room/eras.ts';

describe('the reading order', () => {
  test('starts today and goes back to 2005', () => {
    expect(READING_ORDER).toEqual(['2026', '2025', '2023', '2017', '2015', '2010', '2007', '2005']);
  });
});

describe('blendAt', () => {
  test('sits fully in a chapter while it is being read', () => {
    expect(blendAt(0.5)).toEqual({ from: '2026', to: '2026', k: 0 });
    expect(blendAt(2.4)).toEqual({ from: '2023', to: '2023', k: 0 });
  });

  test('turns into the next chapter’s era around the boundary', () => {
    const before = blendAt(0.9);
    expect(before.from).toBe('2026');
    expect(before.to).toBe('2025');
    expect(before.k).toBeGreaterThan(0);
    expect(before.k).toBeLessThan(0.5);
    expect(blendAt(1).k).toBeCloseTo(0.5, 5);
    const after = blendAt(1.1);
    expect(after.from).toBe('2026');
    expect(after.k).toBeGreaterThan(0.5);
  });

  test('clamps before the first and after the last chapter', () => {
    expect(blendAt(-3)).toEqual({ from: '2026', to: '2026', k: 0 });
    expect(blendAt(42)).toEqual({ from: '2005', to: '2005', k: 0 });
  });

  test('never goes backwards as the reader moves forward', () => {
    let last = -1;
    for (let p = 0; p <= 6; p += 0.01) {
      const b = blendAt(p);
      const value = READING_ORDER.indexOf(b.from) + b.k;
      expect(value).toBeGreaterThanOrEqual(last - 1e-9);
      last = value;
    }
  });
});
