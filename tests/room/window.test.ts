import { describe, expect, test } from 'vitest';
import { cloudX, litWindow, planeAt, rainDrop, starAlpha } from '../../src/room/paint.ts';

describe('the view from the window', () => {
  test('the rain falls: a drop is lower a moment later, and wraps back to the top', () => {
    const now = rainDrop(5, 512, 400, 0);
    const later = rainDrop(5, 512, 400, 0.05);
    expect(later.y).toBeGreaterThan(now.y);
    const ys = Array.from({ length: 40 }, (_, k) => rainDrop(5, 512, 400, k * 0.1).y);
    expect(Math.min(...ys)).toBeLessThan(40);
    expect(Math.max(...ys)).toBeGreaterThan(360);
  });

  test('the same moment always looks the same', () => {
    expect(rainDrop(9, 512, 400, 3.2)).toEqual(rainDrop(9, 512, 400, 3.2));
    expect(litWindow(2, 3, 1, 17)).toBe(litWindow(2, 3, 1, 17));
  });

  test('lights go on and off slowly: one at a time, never all at once', () => {
    const grid = (t: number) =>
      Array.from({ length: 8 * 6 * 5 }, (_, n) =>
        litWindow(n % 8, Math.floor(n / 8) % 6, Math.floor(n / 48), t),
      );
    const changed = (a: boolean[], b: boolean[]) => a.filter((v, i) => v !== b[i]).length;
    expect(changed(grid(10), grid(10 + 1 / 15))).toBeLessThanOrEqual(2);
    expect(changed(grid(10), grid(70))).toBeGreaterThan(5);
    const lit = grid(30).filter(Boolean).length;
    expect(lit).toBeGreaterThan(40);
    expect(lit).toBeLessThan(200);
  });

  test('stars twinkle, clouds drift, and a plane crosses now and then', () => {
    expect(starAlpha(3, 0)).not.toBeCloseTo(starAlpha(3, 0.7), 2);
    expect(cloudX(1, 512, 10)).not.toBe(cloudX(1, 512, 20));
    const seen = Array.from({ length: 300 }, (_, k) => planeAt(512, k * 0.1)).filter(Boolean);
    expect(seen.length).toBeGreaterThan(0);
    expect(seen.length).toBeLessThan(300);
  });
});

describe('the gaming PC', () => {
  test('its lights cycle through neon colours, and come back round', async () => {
    const { neonColor, NEON_PERIOD } = await import('../../src/room/paint.ts');
    const a = neonColor(0);
    const b = neonColor(NEON_PERIOD / 3);
    expect(a).not.toEqual(b);
    neonColor(1.7).forEach((c, i) => expect(c).toBeCloseTo(neonColor(1.7 + NEON_PERIOD)[i]!, 6));
    // Neon: always vivid, never grey.
    for (let t = 0; t < NEON_PERIOD; t += 0.5) {
      const [r, g, bl] = neonColor(t);
      expect(Math.max(r, g, bl) - Math.min(r, g, bl)).toBeGreaterThan(0.5);
    }
  });
});

describe('the screens', () => {
  test('code scrolls up slowly, one file the whole time, with a blinking cursor', async () => {
    const { codeScroll, cursorOn } = await import('../../src/room/paint.ts');
    const a = codeScroll(10);
    const b = codeScroll(10.5);
    expect(b.first + b.offset).toBeGreaterThan(a.first + a.offset);
    expect(b.first + b.offset - (a.first + a.offset)).toBeLessThan(1);
    expect(codeScroll(0)).toEqual({ first: 0, offset: 0 });
    expect(cursorOn(0)).not.toBe(cursorOn(0.6));
  });

  test('the DAW’s playhead runs across the arrangement and wraps', async () => {
    const { playheadX } = await import('../../src/room/paint.ts');
    const xs = Array.from({ length: 200 }, (_, i) => playheadX(1000, 140, i * 0.25));
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(140);
    expect(Math.max(...xs)).toBeLessThanOrEqual(1000);
    expect(playheadX(1000, 140, 2)).toBeGreaterThan(playheadX(1000, 140, 1));
    expect(new Set(xs.map((x) => Math.round(x / 100))).size).toBeGreaterThan(6);
  });
});

describe('the 404 screen', () => {
  test('reads like a Rust compiler error about the missing page', async () => {
    const { lostLines } = await import('../../src/room/paint.ts');
    const lines = lostLines('/blog/old-post');
    expect(lines[0]).toBe('error[E0404]: page not found');
    expect(lines).toContain('  --> /blog/old-post');
    expect(lines.some((l) => l.includes('= help:'))).toBe(true);
  });

  test('a long address is cut short instead of running off the screen', async () => {
    const { lostLines } = await import('../../src/room/paint.ts');
    const arrow = lostLines(`/${'x'.repeat(200)}`).find((l) => l.startsWith('  -->'))!;
    expect(arrow.length).toBeLessThanOrEqual(60);
    expect(arrow.endsWith('…')).toBe(true);
  });
});

describe('the PC’s fans', () => {
  test('three rings stacked down the glass, none touching the next', async () => {
    const { fanLayout } = await import('../../src/room/paint.ts');
    const fans = fanLayout(192, 420);
    expect(fans).toHaveLength(3);
    for (let i = 1; i < fans.length; i++) {
      const [a, b] = [fans[i - 1]!, fans[i]!];
      expect(b.y - a.y, `fans ${i} and ${i + 1}`).toBeGreaterThan(a.r + b.r + a.line);
    }
    for (const f of fans) expect(f.r + f.line / 2).toBeLessThan(192 / 2);
  });
});
