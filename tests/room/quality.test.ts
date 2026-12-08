import { expect, test } from 'vitest';
import { ROOM_QUALITY } from '../../src/room/quality.ts';

test('the room is antialiased', () => {
  // The engine resolves through an off-screen target, so the canvas itself is never multisampled.
  expect(ROOM_QUALITY.sceneSamples).toBe(4);
});

test('the room keeps its shadows and a sharp picture on high-density screens', () => {
  expect(ROOM_QUALITY.directionalShadows).toBe(true);
  expect(ROOM_QUALITY.maxDevicePixelRatio).toBeGreaterThanOrEqual(2);
});
