import { DESK_TOP, type Part } from './layout.ts';

/** How far the standing desk rises, in metres: from sitting height to standing. */
export const LIFT_HEIGHT = 0.35;
/** How long the motor takes, end to end. */
export const LIFT_SECONDS = 2.6;

/** The motor's progress, 0 down to 1 up, moving at a steady rate toward the goal. */
export function stepLift(progress: number, goal: 0 | 1, dt: number): number {
  const step = dt / LIFT_SECONDS;
  return goal > progress ? Math.min(goal, progress + step) : Math.max(goal, progress - step);
}

/** The desk's height above sitting, eased at both ends so it starts and stops softly. */
export function liftHeight(progress: number): number {
  const p = Math.min(1, Math.max(0, progress));
  return LIFT_HEIGHT * p * p * (3 - 2 * p);
}

/**
 * What a part does when the desk rises: its legs stretch, the top and what stands on it rise,
 * the rest (feet, floor, the PC beside it) stays. Only a desk with legs to stretch moves.
 */
export function whenLifted(part: Part, era: readonly Part[]): 'rise' | 'stretch' | null {
  if (!era.some((p) => p.id.startsWith('desk-column'))) return null;
  if (part.id.startsWith('desk-column')) return 'stretch';
  if (/^desk-(top|beam|panel)/.test(part.id)) return 'rise';
  if (part.id.startsWith('desk-')) return null;
  const top = era.find((p) => p.id === 'desk-top');
  if (!top) return null;
  const bottom = part.center[1] - part.half[1];
  const onTop =
    bottom >= DESK_TOP - 0.065 &&
    Math.abs(part.center[0] - top.center[0]) <= top.half[0] &&
    Math.abs(part.center[2] - top.center[2]) <= top.half[2] + 0.02;
  return onTop ? 'rise' : null;
}
