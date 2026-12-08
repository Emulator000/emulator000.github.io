import { describe, expect, test } from 'vitest';
import {
  LIFT_HEIGHT,
  LIFT_SECONDS,
  liftHeight,
  stepLift,
  whenLifted,
} from '../../src/room/desk.ts';
import { roomParts } from '../../src/room/layout.ts';

describe('the standing desk', () => {
  test('rises like a motor: a smooth glide over a couple of seconds, never a jump', () => {
    let progress = 0;
    let height = 0;
    let seconds = 0;
    while (progress < 1) {
      progress = stepLift(progress, 1, 1 / 60);
      const next = liftHeight(progress);
      expect(next).toBeGreaterThanOrEqual(height);
      // At most a few millimetres a frame.
      expect(next - height).toBeLessThan(0.005);
      height = next;
      seconds += 1 / 60;
    }
    expect(seconds).toBeCloseTo(LIFT_SECONDS, 1);
    expect(height).toBeCloseTo(LIFT_HEIGHT, 6);
    expect(stepLift(1, 0, 1 / 60)).toBeLessThan(1);
  });

  test('its legs stretch, its feet stay, and what stands on it goes up with it', () => {
    const parts = roomParts('2026');
    const lift = (id: string) =>
      whenLifted(
        parts.find((p) => p.id === id)!,
        parts,
      );
    expect(lift('desk-column-0')).toBe('stretch');
    expect(lift('desk-foot-0')).toBe(null);
    expect(lift('desk-top')).toBe('rise');
    expect(lift('desk-panel-display')).toBe('rise');
    expect(lift('monitor')).toBe('rise');
    expect(lift('keyboard')).toBe('rise');
    expect(lift('pc-tower')).toBe(null);
  });

  test('a desk without legs to stretch does not move at all', () => {
    const parts = roomParts('2015');
    expect(
      whenLifted(
        parts.find((p) => p.id === 'desk-top')!,
        parts,
      ),
    ).toBe(null);
  });
});
