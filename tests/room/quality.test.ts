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

test('the room draws with WebGL2, the backend every test, still and preview has run on', async () => {
  const { ROOM_RENDERER } = await import('../../src/room/quality.ts');
  // WebGPU only shows up on secure pages, so the LAN preview and the tests never reached it;
  // the live site did, and on some Linux drivers it never drew a frame.
  expect(ROOM_RENDERER.preferWebGpu).toBe(false);
  expect(ROOM_RENDERER.splash).toBe(false);
});
