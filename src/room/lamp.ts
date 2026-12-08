import type { EraId } from '../content/types.ts';
import { eraSpec } from './eras.ts';

/** How quickly the lamp follows a click, in seconds: settled after about four of these. */
const FADE = 0.14;

/** Moves the lamp's level towards where its switch is, frame by frame. */
export function easeLamp(level: number, target: number, dt: number): number {
  const next = level + (target - level) * (1 - Math.exp(-dt / FADE));
  return Math.abs(target - next) < 0.01 ? target : next;
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/**
 * What the lamp does to the room at a level (0 off, 1 on) and a daylight (0 night, 1 day):
 * how bright its own light is, and how much of the room's ambient light is left.
 */
export function lampLight(level: number, daylight: number): { power: number; ambient: number } {
  const night = clamp01(1 - daylight);
  return {
    power: level * (0.3 + 0.7 * night),
    ambient: 1 - (1 - level) * 0.5 * night,
  };
}

/** The time of day in the room: each era keeps its own, and today's desk is evening in the dark theme. */
export function sceneDaylight(era: EraId, theme: 'light' | 'dark'): number {
  return era === '2026' && theme === 'dark' ? 0.2 : eraSpec(era).daylight;
}

/** How brightly a screen glows: a display, not paper, so it eases off in daylight instead of clipping. */
export function screenGlow(daylight: number): number {
  return 1 - 0.05 * clamp01(daylight);
}
