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

test('the room asks for WebGPU first, and the engine falls back to WebGL2 by itself', async () => {
  const { ROOM_RENDERER } = await import('../../src/room/quality.ts');
  // e2e/room.spec.ts runs the room on WebGPU (SwiftShader) to keep this path tested.
  expect(ROOM_RENDERER.preferWebGpu).toBe(true);
  expect(ROOM_RENDERER.splash).toBe(false);
});
