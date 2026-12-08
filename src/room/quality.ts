import type { CreateRendererOptions, RenderQualityOptions } from '@driftengine/core';

/**
 * How the room is drawn. The engine resolves the scene through an off-screen target and
 * leaves it single-sampled unless asked, so without `sceneSamples` every edge is stepped.
 */
export const ROOM_QUALITY = {
  sceneSamples: 4,
  maxDevicePixelRatio: 2,
  directionalShadows: true,
} as const satisfies RenderQualityOptions;

/**
 * How the renderer is chosen: WebGPU first, DriftEngine's main backend, and WebGL2 by itself
 * where WebGPU is missing. A browser test runs the room on WebGPU (SwiftShader) on every build,
 * so the path most visitors take is a tested one. No engine splash: the room lives inside a page.
 */
export const ROOM_RENDERER = {
  splash: false,
  preferWebGpu: true,
} as const satisfies CreateRendererOptions;
