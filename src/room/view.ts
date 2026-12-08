import type { Part, Vec3 } from './layout.ts';
/** Camera helpers: fitting the front view to its frame, and what stands between camera and screen. */

type Vec = readonly [number, number, number];

/**
 * How far back the front camera stands. On a wide frame it comes closer, until only the back
 * wall shows across the frame; on a tall, narrow one it steps back until the subject (the desk,
 * `subject` metres either side of the target) fits. Otherwise it keeps its own distance.
 */
export function fitDistance(o: {
  aspect: number;
  fovYDeg: number;
  halfWidth: number;
  depthToWall: number;
  subject: number;
  distance: number;
}): number {
  const tanHalf = Math.tan((o.fovYDeg * Math.PI) / 360) * o.aspect;
  const nearest = o.subject / tanHalf;
  const furthest = o.halfWidth / tanHalf - o.depthToWall;
  return Math.max(nearest, Math.min(o.distance, furthest));
}

/** Whether the segment from a to b passes through a box (the slab method). */
export function segmentHitsBox(a: Vec, b: Vec, center: Vec, half: Vec): boolean {
  let enter = 0;
  let leave = 1;
  for (let axis = 0; axis < 3; axis++) {
    const start = a[axis]!;
    const step = b[axis]! - start;
    const min = center[axis]! - half[axis]!;
    const max = center[axis]! + half[axis]!;
    if (Math.abs(step) < 1e-9) {
      if (start < min || start > max) return false;
      continue;
    }
    let t0 = (min - start) / step;
    let t1 = (max - start) / step;
    if (t0 > t1) [t0, t1] = [t1, t0];
    enter = Math.max(enter, t0);
    leave = Math.min(leave, t1);
    if (enter > leave) return false;
  }
  return true;
}

/** The object a part belongs to: the lamp's pole hides with its shade. */
export function groupOf(id: string): string {
  const [first, second] = id.split('-');
  return second === 'left' || second === 'right' ? `${first}-${second}` : first!;
}

/** What never hides: the screen and what holds it, and the room itself. */
const NEVER_HIDES = /^(desk|monitor|laptop|screen|keyboard|floor|wall|rug|window|shelf)/;

/** Whether an object may shrink away when it stands between the camera and the screen. */
export function mayHide(group: string): boolean {
  return !NEVER_HIDES.test(group);
}

/** The box around a set of parts. */
export function boxAround(parts: readonly Part[]): { center: Vec3; half: Vec3 } {
  const lo: Vec3 = [Infinity, Infinity, Infinity];
  const hi: Vec3 = [-Infinity, -Infinity, -Infinity];
  for (const p of parts)
    for (let i = 0; i < 3; i++) {
      lo[i] = Math.min(lo[i]!, p.center[i]! - p.half[i]!);
      hi[i] = Math.max(hi[i]!, p.center[i]! + p.half[i]!);
    }
  return {
    center: [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2],
    half: [(hi[0] - lo[0]) / 2, (hi[1] - lo[1]) / 2, (hi[2] - lo[2]) / 2],
  };
}
