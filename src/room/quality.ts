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
 * How the renderer is chosen. WebGL2 every time: WebGPU only exists on secure pages, so the LAN
 * preview, the browser tests and the stills all ran on WebGL2, and the live site was the first
 * place WebGPU was tried, where on some Linux drivers it never drew. The room ships on the backend
 * that was tested. No engine splash either: the room lives inside a page.
 */
export const ROOM_RENDERER = {
  splash: false,
  preferWebGpu: false,
} as const satisfies CreateRendererOptions;
