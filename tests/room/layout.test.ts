import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { ERA_IDS } from '../../src/content/types.ts';
import { ERAS, eraSpec } from '../../src/room/eras.ts';
import { DESK_TOP, type Part, roomParts } from '../../src/room/layout.ts';

const overlaps = (a: Part, b: Part) =>
  [0, 1, 2].every((i) => Math.abs(a.center[i]! - b.center[i]!) < a.half[i]! + b.half[i]! - 1e-9);

describe('eras', () => {
  test('every era has a full spec', () => {
    expect(ERAS.map((e) => e.id)).toEqual([...ERA_IDS]);
    expect(eraSpec('2005')).toMatchObject({ city: 'modena', sky: 'night', desk: 'crt' });
    expect(eraSpec('2015')).toMatchObject({ city: 'dublin', sky: 'rain', desk: 'laptop' });
    expect(eraSpec('2026')).toMatchObject({ city: 'milan', sky: 'day', desk: 'superwide' });
  });
});

describe('roomParts', () => {
  for (const era of ERA_IDS) {
    test(`${era} has one screen and one window`, () => {
      const parts = roomParts(era);
      expect(parts.filter((p) => p.role === 'screen')).toHaveLength(1);
      expect(parts.filter((p) => p.role === 'window')).toHaveLength(1);
    });
  }

  test('the synth arrives after 2007, when the music started', () => {
    expect(roomParts('2005').some((p) => p.role === 'synth' || p.role === 'synth-key')).toBe(false);
    for (const era of ERA_IDS.filter((e) => e !== '2005')) {
      expect(roomParts(era).filter((p) => p.role === 'synth')).toHaveLength(1);
    }
  });

  test('the synth has 25 keys from C3 to C5, none overlapping', () => {
    const keys = roomParts('2010').filter((p) => p.role === 'synth-key');
    expect(keys.map((k) => k.note).sort((a, b) => a! - b!)).toEqual(
      Array.from({ length: 25 }, (_, i) => 48 + i),
    );
    for (let i = 0; i < keys.length; i += 1)
      for (let j = i + 1; j < keys.length; j += 1) expect(overlaps(keys[i]!, keys[j]!)).toBe(false);
  });

  test('the computer keyboard has the letters, digits and the big keys', () => {
    const codes = new Set(roomParts('2017').flatMap((p) => (p.role === 'key' ? [p.keyCode] : [])));
    for (const code of ['KeyA', 'KeyZ', 'Digit0', 'Space', 'Enter', 'Backspace'])
      expect(codes).toContain(code);
  });

  test('the ticket to Bonn is only on the 2023 desk, and the lamp is gone in daylight', () => {
    for (const era of ERA_IDS) {
      const parts = roomParts(era);
      expect(parts.some((p) => p.id === 'ticket-bonn')).toBe(era === '2023');
      expect(parts.some((p) => p.role === 'lamp')).toBe(era !== '2026');
    }
  });

  test('the shelf fills up over the years', () => {
    const books = (era: (typeof ERA_IDS)[number]) =>
      roomParts(era).filter((p) => p.id.startsWith('book-')).length;
    expect(books('2026')).toBeGreaterThan(books('2005'));
  });

  test('ids are unique within an era', () => {
    const ids = roomParts('2023').map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('the desk', () => {
  const INNER =
    /^(key-|synth-key-|synth-pad-|screen|plant$|lamp$|lamp-stem|monitor$|monitor-2$|monitor-arm|monitor-2-arm|laptop-lid)/;
  for (const era of ERA_IDS) {
    test(`nothing standing on the ${era} desk overlaps`, () => {
      const standing = roomParts(era).filter(
        (p) => !INNER.test(p.id) && Math.abs(p.center[1] - p.half[1] - DESK_TOP) < 1e-6,
      );
      for (let i = 0; i < standing.length; i += 1)
        for (let j = i + 1; j < standing.length; j += 1)
          expect(
            overlaps(standing[i]!, standing[j]!),
            `${standing[i]!.id} / ${standing[j]!.id}`,
          ).toBe(false);
    });
  }
});

test('the chair stands on a base with wheels', () => {
  const parts = roomParts('2005');
  const arms = parts.filter((p) => p.id.startsWith('chair-arm-'));
  const wheels = parts.filter((p) => p.id.startsWith('chair-wheel-'));
  expect(arms).toHaveLength(4);
  expect(wheels).toHaveLength(4);
  // The wheels touch the floor.
  for (const w of wheels) expect(w.center[1] - w.half[1]).toBeCloseTo(0, 6);
});

describe('the screen picture', () => {
  test('every era paints its screen at the screen’s own proportions, never stretched', async () => {
    const { screenCanvasSize } = await import('../../src/room/layout.ts');
    for (const era of ['2005', '2007', '2010', '2015', '2017', '2023', '2025', '2026'] as const) {
      const screen = roomParts(era).find((p) => p.role === 'screen')!;
      const size = screenCanvasSize(screen);
      expect(size.height).toBe(640);
      expect(size.width / size.height).toBeCloseTo(screen.half[0] / screen.half[1], 2);
    }
  });
});

/** Width and height of a WebP file, read from its header. */
function webpSize(file: string): { width: number; height: number } {
  const b = readFileSync(file);
  const chunk = b.toString('ascii', 12, 16);
  if (chunk === 'VP8X') return { width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3) };
  if (chunk === 'VP8L') {
    const bits = b.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
}

describe('the picture on today’s screen', () => {
  test('has the ultrawide’s own proportions, so it is neither stretched nor cropped', () => {
    const screen = roomParts('2026').find((p) => p.role === 'screen')!;
    const { width, height } = webpSize('public/images/room/numen-wide.webp');
    expect(width / height).toBeCloseTo(screen.half[0] / screen.half[1], 1);
    expect(Math.abs(width / height / (screen.half[0] / screen.half[1]) - 1)).toBeLessThan(0.01);
  });
});

describe('the keyboards', () => {
  test('every key sits inside the keyboard or laptop it belongs to', () => {
    for (const era of ['2005', '2007', '2010', '2015', '2017', '2023', '2025', '2026'] as const) {
      const parts = roomParts(era);
      const body =
        parts.find((p) => p.id === 'laptop-base') ?? parts.find((p) => p.id === 'keyboard')!;
      for (const key of parts.filter((p) => p.role === 'key')) {
        for (const axis of [0, 2] as const) {
          const out =
            Math.abs(key.center[axis] - body.center[axis]) + key.half[axis] - body.half[axis];
          expect(out, `${era} ${key.id} axis ${axis}`).toBeLessThanOrEqual(-0.002);
        }
      }
    }
  });
});

describe('shadows', () => {
  test('the furniture casts shadows, so nothing on the desk throws one through it', async () => {
    const { castsShadow } = await import('../../src/room/layout.ts');
    const parts = roomParts('2026');
    const byId = (id: string) => parts.find((p) => p.id === id)!;
    expect(castsShadow(byId('desk-top'))).toBe(true);
    expect(castsShadow(byId('shelf'))).toBe(true);
    expect(castsShadow(byId('chair-seat'))).toBe(true);
  });

  test('the room’s shell does not, or the walls would put the whole room in shade', async () => {
    const { castsShadow } = await import('../../src/room/layout.ts');
    const parts = roomParts('2026');
    for (const id of ['floor', 'wall-back', 'wall-left', 'rug', 'window-frame'])
      expect(castsShadow(parts.find((p) => p.id === id)!), id).toBe(false);
  });
});

describe('2025', () => {
  test('is a night at the music desk: the synth, the headphones, and a DAW on the screen', async () => {
    const { eraSpec } = await import('../../src/room/eras.ts');
    const spec = eraSpec('2025');
    expect(spec.synth).toBe(true);
    expect(spec.props).toContain('headphones');
    expect(spec.daylight).toBeLessThan(0.3);
    const { SCREEN_LOOK } = await import('../../src/room/paint.ts');
    expect(SCREEN_LOOK['2025']).toBeDefined();
  });
});

describe('2007', () => {
  test('is the first desk with the synth: the CRT at night, and music on the screen', async () => {
    const { eraSpec } = await import('../../src/room/eras.ts');
    expect(eraSpec('2005').synth).toBe(false);
    const spec = eraSpec('2007');
    expect(spec.synth).toBe(true);
    expect(spec.desk).toBe('crt');
    const { SCREEN_LOOK } = await import('../../src/room/paint.ts');
    expect(SCREEN_LOOK['2007']).toBeDefined();
  });
});

describe('props', () => {
  test('nothing on the desk overlaps the synth, in any era', () => {
    for (const era of ERA_IDS) {
      const parts = roomParts(era);
      const synth = parts.find((p) => p.role === 'synth');
      if (!synth) continue;
      const others = parts.filter(
        (p) =>
          !/^(synth|desk-|floor|wall-|rug|shelf|window|chair|book)/.test(p.id) &&
          p.role !== 'synth-key',
      );
      for (const o of others) {
        const apart = [0, 1, 2].some(
          (a) => Math.abs(o.center[a]! - synth.center[a]!) >= o.half[a]! + synth.half[a]!,
        );
        expect(apart, `${era} ${o.id}`).toBe(true);
      }
    }
  });
});

describe('the 49-inch screen', () => {
  test('from 2023 on the desk has one 32:9 super-ultrawide', async () => {
    const { eraSpec } = await import('../../src/room/eras.ts');
    for (const era of ['2023', '2025', '2026'] as const) {
      expect(eraSpec(era).desk, era).toBe('superwide');
      const screen = roomParts(era).find((p) => p.role === 'screen')!;
      expect(screen.half[0] / screen.half[1], era).toBeCloseTo(32 / 9, 1);
      expect(screen.half[0] * 2, era).toBeGreaterThan(1.1);
    }
    expect(eraSpec('2017').desk).not.toBe('superwide');
  });

  test('the monitor touches nothing but its own stand and screen', () => {
    for (const era of ['2023', '2025', '2026'] as const) {
      const parts = roomParts(era);
      const monitor = parts.find((p) => p.id === 'monitor')!;
      for (const o of parts.filter(
        (p) => !/^(monitor|screen|desk-|floor|wall-|rug|window|shelf|book)/.test(p.id),
      ))
        expect(overlaps(monitor, o), `${era} ${o.id}`).toBe(false);
    }
  });
});

describe('the curve', () => {
  test('the 49-inch bends like an 1800R screen: the edges come about ten centimetres forward', async () => {
    const { arcOffset } = await import('../../src/room/layout.ts');
    expect(arcOffset(0, 1.8)).toBe(0);
    expect(arcOffset(0.595, 1.8)).toBeCloseTo(0.101, 2);
    expect(arcOffset(-0.3, 1.8)).toBeCloseTo(arcOffset(0.3, 1.8), 9);
    const parts = roomParts('2026');
    for (const id of ['monitor', 'screen'])
      expect(parts.find((p) => p.id === id)!.curve, id).toBe(1.8);
    expect(roomParts('2017').find((p) => p.id === 'screen')!.curve).toBeUndefined();
  });
});

describe('the desk', () => {
  /** Which object a part belongs to: a screen with its monitor, keys with their keyboard. */
  const objectOf = (id: string, laptop: boolean): string => {
    if (laptop && /^(laptop|screen$|key-)/.test(id)) return 'laptop';
    if (/^(monitor|screen)(-2)?/.test(id))
      return id.endsWith('-2') || /-2-/.test(id) ? 'monitor-2' : 'monitor';
    if (/^(key-|keyboard)/.test(id)) return 'keyboard';
    const m = /^(synth|lamp|plant|mic|speaker-left|speaker-right|studio-left|studio-right)/.exec(
      id,
    );
    return m ? m[1]! : id;
  };
  /** A curved part, as the space it really takes: its edges come forward along the arc. */
  const reach = (p: Part): Part => {
    if (!p.curve) return p;
    const forward = p.curve - Math.sqrt(p.curve ** 2 - p.half[0] ** 2);
    return {
      ...p,
      center: [p.center[0], p.center[1], p.center[2] + forward / 2],
      half: [p.half[0], p.half[1], p.half[2] + forward / 2],
    };
  };

  test('no two things on any desk run into each other', () => {
    for (const era of ERA_IDS) {
      const parts = roomParts(era);
      const laptop = parts.some((p) => p.id === 'laptop-base');
      const things = parts.filter(
        (p) => !/^(desk-|floor|wall-|rug|window|shelf|book|chair|tower)/.test(p.id),
      );
      for (let i = 0; i < things.length; i += 1)
        for (let j = i + 1; j < things.length; j += 1) {
          const a = things[i]!;
          const b = things[j]!;
          if (objectOf(a.id, laptop) === objectOf(b.id, laptop)) continue;
          expect(overlaps(reach(a), reach(b)), `${era}: ${a.id} and ${b.id}`).toBe(false);
        }
    }
  });
});

describe('the studio', () => {
  const has = (era: (typeof ERA_IDS)[number], id: string) =>
    roomParts(era).some((p) => p.id === id);

  test('every desk has a pair of speakers: small ones first, studio monitors from 2023', () => {
    for (const era of ERA_IDS) {
      const studio = Number(era) >= 2023;
      for (const side of ['left', 'right']) {
        expect(has(era, `${studio ? 'studio' : 'speaker'}-${side}`), `${era} ${side}`).toBe(true);
        expect(has(era, `${studio ? 'speaker' : 'studio'}-${side}`), `${era} ${side}`).toBe(false);
      }
    }
    const tweeter = roomParts('2026').find((p) => p.id === 'studio-left-tweeter')!;
    expect(tweeter.color.toLowerCase()).toBe('#e3b23c');
    const small = roomParts('2010').find((p) => p.id === 'speaker-left')!;
    const big = roomParts('2026').find((p) => p.id === 'studio-left')!;
    expect(big.half[1]).toBeGreaterThan(small.half[1] * 1.5);
  });

  test('the condenser microphone and its stand arrive in 2017', () => {
    for (const era of ERA_IDS) {
      const expected = Number(era) >= 2017;
      for (const id of ['mic-base', 'mic-stand', 'mic'])
        expect(has(era, id), `${era} ${id}`).toBe(expected);
    }
  });

  test('from 2023 the desk is a standing desk: a dark top on two columns with feet, and its panel', () => {
    for (const era of ERA_IDS) {
      const standing = Number(era) >= 2023;
      expect(
        has(era, 'desk-column-0') && has(era, 'desk-foot-1') && has(era, 'desk-panel'),
        era,
      ).toBe(standing);
      expect(has(era, 'desk-leg-0'), era).toBe(!standing);
    }
    expect(roomParts('2026').find((p) => p.id === 'desk-top')!.color).toBe('#1f2024');
  });
});

describe('the view of the screens', () => {
  /** Whether the segment from a to b passes through a part's box. */
  const blocks = (a: number[], b: number[], p: Part) => {
    let t0 = 0;
    let t1 = 1;
    for (let i = 0; i < 3; i += 1) {
      const d = b[i]! - a[i]!;
      const lo = p.center[i]! - p.half[i]!;
      const hi = p.center[i]! + p.half[i]!;
      if (Math.abs(d) < 1e-12) {
        if (a[i]! < lo || a[i]! > hi) return false;
        continue;
      }
      let ta = (lo - a[i]!) / d;
      let tb = (hi - a[i]!) / d;
      if (ta > tb) [ta, tb] = [tb, ta];
      t0 = Math.max(t0, ta);
      t1 = Math.min(t1, tb);
      if (t0 > t1) return false;
    }
    return t1 > 0.001 && t0 < 0.999;
  };

  test('nothing on the desk stands between the camera and a screen, in any era', async () => {
    const { cameraAt } = await import('../../src/room/layout.ts');
    const eye = cameraAt();
    const hidden = new Set<string>();
    for (const era of ERA_IDS) {
      const parts = roomParts(era);
      for (const screen of parts.filter((p) => p.role === 'screen' || p.role === 'screen-side')) {
        const own = screen.id.endsWith('-2')
          ? /^(monitor-2|screen-2)/
          : /^(monitor|screen|laptop)(?!-2)/;
        const others = parts.filter(
          (p) =>
            !own.test(p.id) &&
            !/^(desk-|floor|wall-|rug|window|shelf|book|key-|keyboard)/.test(p.id),
        );
        for (const u of [-0.98, -0.6, -0.3, 0, 0.3, 0.6, 0.98])
          for (const v of [-0.7, 0, 0.7]) {
            const x = screen.center[0] + u * screen.half[0];
            const forward = screen.curve
              ? screen.curve - Math.sqrt(screen.curve ** 2 - (u * screen.half[0]) ** 2)
              : 0;
            const point = [
              x,
              screen.center[1] + v * screen.half[1],
              screen.center[2] + screen.half[2] + forward + 0.002,
            ];
            for (const o of others)
              if (blocks(eye, point, o)) hidden.add(`${era}: ${o.id} hides ${screen.id}`);
          }
      }
    }
    expect([...hidden]).toEqual([]);
  });
});

describe('the gaming PC', () => {
  test('stands on the floor by the desk from 2023, with a glowing window', () => {
    for (const era of ERA_IDS) {
      const parts = roomParts(era);
      const tower = parts.find((p) => p.id === 'pc-tower');
      expect(Boolean(tower), era).toBe(Number(era) >= 2023);
      if (!tower) continue;
      expect(tower.center[1] - tower.half[1]).toBeCloseTo(0, 6);
      expect(parts.find((p) => p.id === 'pc-glass')?.role).toBe('rgb');
      for (const leg of parts.filter((p) => /^desk-(column|foot|top)/.test(p.id)))
        expect(overlaps(tower, leg), leg.id).toBe(false);
    }
  });
});
