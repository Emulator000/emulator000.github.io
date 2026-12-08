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
 * The room as a draft, for browser tests: they draw in software, where the full room takes most
 * of a second a frame, and they check where things are and what happens, not looks. A draft
 * frame is about a seventh of that.
 */
export const DRAFT_QUALITY = {
  sceneSamples: 1,
  maxDevicePixelRatio: 1,
  directionalShadows: false,
  pointShadows: false,
  maxDrawingBufferPixels: 100_000,
} as const satisfies RenderQualityOptions;

/**
 * Whether to draw the draft: asked for with `?draft`, or by the browser's storage, which the
 * browser tests fill in for every page they open. Never by default.
 */
export function wantsDraft(
  search: string,
  storage: () => Pick<Storage, 'getItem'> | null,
): boolean {
  if (new URLSearchParams(search).has('draft')) return true;
  // Reached inside the try: a browser that blocks storage throws on the reach itself.
  try {
    return storage()?.getItem('room-quality') === 'draft';
  } catch {
    return false;
  }
}

/**
 * How the renderer is chosen: WebGPU first, DriftEngine's main backend, and WebGL2 by itself
 * where WebGPU is missing. A browser test runs the room on WebGPU (SwiftShader) on every build,
 * so the path most visitors take is a tested one. No engine splash: the room lives inside a page.
 */
export const ROOM_RENDERER = {
  splash: false,
  preferWebGpu: true,
} as const satisfies CreateRendererOptions;
