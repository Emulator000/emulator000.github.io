import { describe, expect, test } from 'vitest';
import { ERAS } from '../../src/room/eras.ts';
import { CAMERA, DESK_TOP, type Vec3, cameraAt } from '../../src/room/layout.ts';
import { earsAt, sideOf, speakerSpots } from '../../src/room/speakers.ts';

/** The camera after dragging: the same orbit around the target, turned by `yaw`. */
function orbit(yaw: number): Vec3 {
  const { target, pitch, distance } = CAMERA;
  return [
    target[0] + Math.sin(yaw) * Math.cos(pitch) * distance,
    target[1] + Math.sin(pitch) * distance,
    target[2] + Math.cos(yaw) * Math.cos(pitch) * distance,
  ];
}

describe('the room’s speakers', () => {
  test('every desk has a left and a right speaker, on the desk, left of each other', () => {
    for (const era of ERAS) {
      const spots = speakerSpots(era.id);
      expect(spots, era.id).not.toBeNull();
      expect(spots!.left[0]).toBeLessThan(spots!.right[0]);
      expect(spots!.left[1]).toBeGreaterThan(DESK_TOP);
    }
  });

  test('the ears sit at the camera and face what it looks at, in the engine’s convention', () => {
    const position = cameraAt();
    const ears = earsAt(position, CAMERA.target);
    expect([ears.x, ears.y, ears.z]).toEqual(position);
    // DriftEngine: yaw 0 faces −Z, pitch up is positive.
    const forward = [
      Math.sin(ears.yaw) * Math.cos(ears.pitch),
      Math.sin(ears.pitch),
      -Math.cos(ears.yaw) * Math.cos(ears.pitch),
    ];
    const to = CAMERA.target.map((v, i) => v - position[i]!);
    const length = Math.hypot(...to);
    forward.forEach((v, i) => expect(v).toBeCloseTo(to[i]! / length, 6));
  });

  test('at rest the left speaker is heard on the left and the right one on the right', () => {
    const ears = earsAt(cameraAt(), CAMERA.target);
    for (const era of ERAS) {
      const { left, right } = speakerSpots(era.id)!;
      expect(sideOf(ears, left), era.id).toBeLessThan(0);
      expect(sideOf(ears, right), era.id).toBeGreaterThan(0);
    }
  });

  test('turning the view turns the sound: the stereo spread and the nearer speaker change', () => {
    const { left, right } = speakerSpots('2015')!;
    const at = (turn: number) => {
      const position = orbit(CAMERA.yaw + turn);
      const ears = earsAt(position, CAMERA.target);
      const far = (p: Vec3) =>
        Math.hypot(p[0] - position[0], p[1] - position[1], p[2] - position[2]);
      return { spread: sideOf(ears, right) - sideOf(ears, left), nearer: far(left) - far(right) };
    };
    const one = at(-0.45);
    const other = at(0.45);
    // Seen from one end of the drag the speakers are a good third wider apart than from the other,
    expect(one.spread / other.spread).toBeGreaterThan(1.35);
    // and the right speaker comes clearly nearer than the left as the view turns.
    expect(other.nearer - one.nearer).toBeGreaterThan(0.9);
  });
});
