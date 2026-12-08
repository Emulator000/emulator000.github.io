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

test('a draft for browser tests: the same room, drawn as cheaply as it can be', async () => {
  const { DRAFT_QUALITY } = await import('../../src/room/quality.ts');
  // Browser tests draw in software; they check where things are and what happens, not looks.
  expect(DRAFT_QUALITY.sceneSamples).toBe(1);
  expect(DRAFT_QUALITY.maxDevicePixelRatio).toBe(1);
  expect(DRAFT_QUALITY.directionalShadows).toBe(false);
  expect(DRAFT_QUALITY.pointShadows).toBe(false);
  // The cost of a frame follows its area: a draft is never more than a small picture.
  expect(DRAFT_QUALITY.maxDrawingBufferPixels).toBeLessThanOrEqual(250_000);
});

test('the draft is asked for by the address or by the browser’s storage, never by default', async () => {
  const { wantsDraft } = await import('../../src/room/quality.ts');
  const stored = (value: string | null) => () => ({ getItem: () => value });
  expect(wantsDraft('?debug&draft', () => null)).toBe(true);
  expect(wantsDraft('', stored('draft'))).toBe(true);
  expect(wantsDraft('?debug', stored(null))).toBe(false);
  expect(wantsDraft('', () => null)).toBe(false);
  // A browser that blocks storage throws on reaching it at all: that is no draft, and no error.
  const blocked = () => {
    throw new DOMException('denied', 'SecurityError');
  };
  expect(wantsDraft('', blocked)).toBe(false);
});
