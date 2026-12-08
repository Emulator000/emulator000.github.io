import { describe, expect, test } from 'vitest';
import { easeLamp, lampLight, sceneDaylight, screenGlow } from '../../src/room/lamp.ts';

describe('the lamp', () => {
  test('fades instead of snapping, and settles in well under a second', () => {
    const tenth = easeLamp(1, 0, 0.1);
    expect(tenth).toBeGreaterThan(0.2);
    expect(tenth).toBeLessThan(0.8);
    let level = 1;
    for (let t = 0; t < 0.8; t += 1 / 60) level = easeLamp(level, 0, 1 / 60);
    expect(level).toBe(0);
  });

  test('switched off, the room loses the lamp and gets darker at night', () => {
    const on = lampLight(1, 0);
    const off = lampLight(0, 0);
    expect(off.power).toBe(0);
    expect(on.power).toBeGreaterThan(0.9);
    expect(off.ambient).toBeLessThan(on.ambient * 0.7);
  });

  test('in daylight the lamp still shows, but the room barely changes', () => {
    expect(lampLight(1, 1).power).toBeGreaterThan(0.2);
    expect(lampLight(0, 1).ambient).toBeGreaterThan(0.9);
  });
});

describe('the light in the room', () => {
  test('in the dark theme today’s desk is evening, so the lamp lights it properly', () => {
    expect(sceneDaylight('2026', 'light')).toBe(1);
    expect(sceneDaylight('2026', 'dark')).toBeLessThan(0.3);
    expect(lampLight(1, sceneDaylight('2026', 'dark')).power).toBeGreaterThan(0.7);
  });

  test('the other eras keep their own time of day in both themes', () => {
    expect(sceneDaylight('2005', 'dark')).toBe(sceneDaylight('2005', 'light'));
  });

  test('a screen glows less in daylight, so it never washes out to white', () => {
    expect(screenGlow(1)).toBeLessThan(screenGlow(0));
    expect(screenGlow(1)).toBeGreaterThanOrEqual(0.9);
  });
});
