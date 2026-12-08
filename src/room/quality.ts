import type { RenderQualityOptions } from '@driftengine/core';

/**
 * How the room is drawn. The engine resolves the scene through an off-screen target and
 * leaves it single-sampled unless asked, so without `sceneSamples` every edge is stepped.
 */
export const ROOM_QUALITY = {
  sceneSamples: 4,
  maxDevicePixelRatio: 2,
  directionalShadows: true,
} as const satisfies RenderQualityOptions;
