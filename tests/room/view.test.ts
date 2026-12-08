import { describe, expect, test } from 'vitest';
import { READING_ORDER } from '../../src/room/eras.ts';
import { type Part, roomParts } from '../../src/room/layout.ts';
import { boxAround, fitDistance, groupOf, mayHide, segmentHitsBox } from '../../src/room/view.ts';

describe('the front view', () => {
  test('on a wide frame the camera comes close enough that only the back wall shows across it', () => {
    const d = fitDistance({
      aspect: 2.58,
      fovYDeg: 30,
      halfWidth: 2,
      depthToWall: 0.35,
      subject: 1.1,
      distance: 4.2,
    });
    // The half-width seen at the wall: (d + depth) * tan(fov/2) * aspect, no wider than the wall.
    expect((d + 0.35) * Math.tan(Math.PI / 12) * 2.58).toBeCloseTo(2, 5);
  });

  test('on an ordinary frame it keeps its own distance', () => {
    expect(
      fitDistance({
        aspect: 1.6,
        fovYDeg: 30,
        halfWidth: 2,
        depthToWall: 0.35,
        subject: 1.1,
        distance: 3,
      }),
    ).toBe(3);
  });

  test('on a tall, narrow frame it steps back until the whole desk fits', () => {
    const d = fitDistance({
      aspect: 0.8,
      fovYDeg: 30,
      halfWidth: 2,
      depthToWall: 0.35,
      subject: 1.1,
      distance: 3,
    });
    expect(d * Math.tan(Math.PI / 12) * 0.8).toBeCloseTo(1.1, 5);
  });
});

describe('what hides the monitor', () => {
  // The chair as the room has it: seat to the top of its back, 0 to 1.07 m.
  const chair = { center: [1.6, 0.535, 1.3] as const, half: [0.26, 0.535, 0.26] as const };

  test('a part on the line from the camera to the monitor is in the way', () => {
    expect(segmentHitsBox([1.6, 0.9, 4], [1.6, 1.1, 0.3], chair.center, chair.half)).toBe(true);
  });

  test('a part beside the line, or behind the monitor, is not', () => {
    expect(segmentHitsBox([3.5, 2, 4], [2.2, 1.1, 0.3], chair.center, chair.half)).toBe(false);
    expect(segmentHitsBox([1.6, 0.9, 4], [1.6, 0.9, 2.5], chair.center, chair.half)).toBe(false);
  });
});

describe('what may hide', () => {
  test('nothing that holds the screen: in every era the screen keeps its monitor, or its laptop', () => {
    for (const era of READING_ORDER) {
      const parts = roomParts(era);
      const screen = parts.find((p) => p.role === 'screen')!;
      const groups = new Map<string, Part[]>();
      for (const p of parts) {
        const group = groupOf(p.id);
        if (mayHide(group)) groups.set(group, [...(groups.get(group) ?? []), p]);
      }
      for (const [group, list] of groups) {
        const { center, half } = boxAround(list);
        // The screen's own face, a hair in front of it: an object whose box takes it in holds it.
        const face = [screen.center[0], screen.center[1], screen.center[2] + screen.half[2]];
        const holds = face.every((v, i) => Math.abs(v - center[i]!) <= half[i]! + 0.01);
        expect(holds, `${era}: ${group}`).toBe(false);
      }
    }
  });
});
