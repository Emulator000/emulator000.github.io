import type { StoryProgress } from '../client/story.ts';
import { currentTheme } from '../client/theme.ts';
import type { EraId } from '../content/types.ts';
import { ERAS } from './eras.ts';
import { SCREEN_LOOK, paintCode, paintDaw } from './paint.ts';
import { type Part, roomParts } from './layout.ts';
import { initHints, learn } from './hints.ts';
import { type RoomHandle, createRoom } from './scene.ts';

declare global {
  interface Window {
    __room?: { backend: string; ready: boolean; readonly lamp: number };
    __roomDebug?: {
      screenPoint(): { x: number; y: number } | null;
      partPoint(id: string): { x: number; y: number } | null;
      pick(x: number, y: number): string | null;
    };
  }
}

export interface Mounted {
  room: RoomHandle;
  onPick(listener: (part: Part) => void): void;
  /** The computer keys of the era on screen, so typing can press them. */
  onKeyParts(listener: (parts: Part[]) => void): void;
}

/** Puts the live room on the stage. Returns null if the device cannot draw it. */
export async function mount(stage: HTMLElement): Promise<Mounted | null> {
  const params = new URLSearchParams(location.search);
  const still = params.get('still');
  const stillEra = ERAS.some((e) => e.id === still) ? (still as EraId) : undefined;
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  stage.prepend(canvas);

  const listeners: ((part: Part) => void)[] = [];
  const pictures = {
    numen: loadImage('/images/room/numen-wide.webp'),
    crystalsoft: loadImage('/images/crystalsoft-2006.png'),
  };
  let room: RoomHandle;
  try {
    room = await createRoom(canvas, {
      still: stillEra,
      paintScreen: (ctx, era, t) => paintEraScreen(ctx, era, pictures, t),
      onPick: (part) => listeners.forEach((listener) => listener(part)),
      onLook: () => learn(stage, 'look'),
    });
  } catch {
    canvas.remove();
    return null;
  }

  // Pictures that arrive late repaint the screen they belong on.
  for (const picture of Object.values(pictures))
    picture.addEventListener('load', () => room.ownScreen(false));

  initHints(stage);
  room.setTheme(currentTheme(document.documentElement));
  addEventListener('theme:change', (e) =>
    room.setTheme((e as CustomEvent<'light' | 'dark'>).detail),
  );
  if (!stillEra) {
    addEventListener('story:progress', (e) =>
      room.setPosition((e as CustomEvent<StoryProgress>).detail.position),
    );
  } else {
    stage.dataset.still = '';
  }

  // Draw only while the stage is on screen and the tab is visible.
  let onScreen = true;
  const sync = () =>
    onScreen && document.visibilityState === 'visible' ? room.resume() : room.pause();
  new IntersectionObserver(([entry]) => {
    onScreen = entry?.isIntersecting ?? true;
    sync();
  }).observe(stage);
  document.addEventListener('visibilitychange', sync);

  // The room fades in over the still only once its screen pictures are in and a few frames are
  // drawn: nothing half-painted ever shows.
  let frames = 0;
  const pictured = Promise.race([
    Promise.all(Object.values(pictures).map((p) => p.decode().catch(() => undefined))),
    new Promise((resolve) => setTimeout(resolve, 500)),
  ]);
  const reveal = () => {
    frames += 1;
    if (frames < 2) return void requestAnimationFrame(reveal);
    stage.dataset.live = '';
    revealed = true;
    signal();
  };
  // Tests and the stills script wait for this: the room drawn and its controls attached.
  let revealed = false;
  let controlsReady = Boolean(stillEra);
  const signal = () => {
    if (!revealed || !controlsReady) return;
    if (stillEra || params.has('debug') || import.meta.env.DEV) {
      window.__roomDebug = {
        screenPoint: () => room.project(room.screenCenter()),
        partPoint: (id: string) => {
          const part = roomParts(room.era).find((p) => p.id === id);
          return part
            ? room.project([part.center[0], part.center[1] + part.half[1], part.center[2]])
            : null;
        },
        pick: (x: number, y: number) => room.pickAtPage(x, y)?.id ?? null,
      };
      window.__room = {
        backend: room.backend,
        ready: true,
        get lamp() {
          return room.lamp;
        },
      };
    }
  };
  void pictured.then(() => {
    room.ownScreen(false);
    requestAnimationFrame(reveal);
  });

  const mounted: Mounted = {
    room,
    onPick: (listener) => listeners.push(listener),
    onKeyParts: (listener) => {
      let era: EraId | null = null;
      const check = () => {
        if (room.era !== era) {
          era = room.era;
          listener(roomParts(era).filter((p) => p.role === 'key'));
        }
        requestAnimationFrame(check);
      };
      check();
    },
  };
  if (!stillEra) {
    const { attachControls } = await import('./controls.ts');
    const { createSynth } = await import('./synth.ts');
    attachControls(mounted, stage, createSynth(mounted));
    controlsReady = true;
    signal();
  }
  return mounted;
}

function loadImage(src: string): HTMLImageElement {
  const img = new Image();
  img.src = src;
  return img;
}

/** What each era's screen shows when nobody is typing: code, the 2006 logo, numen.it today. */
function paintEraScreen(
  ctx: CanvasRenderingContext2D,
  era: EraId,
  pictures: { numen: HTMLImageElement; crystalsoft: HTMLImageElement },
  t = 0,
): void {
  const { width: w, height: h } = ctx.canvas;
  if (era === '2026' && pictures.numen.complete && pictures.numen.naturalWidth > 0) {
    // Cover the screen without stretching: crop the picture to the screen's shape.
    const img = pictures.numen;
    const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const sw = w / scale;
    const sh = h / scale;
    ctx.drawImage(img, (img.naturalWidth - sw) / 2, 0, sw, sh, 0, 0, w, h);
    return;
  }
  if (era === '2025' || era === '2007') return paintDaw(ctx, era, t);
  paintCode(
    ctx,
    SCREEN_LOOK[era],
    ERAS.findIndex((e) => e.id === era),
    t,
  );
  if (era === '2005' && pictures.crystalsoft.complete && pictures.crystalsoft.naturalWidth > 0) {
    const img = pictures.crystalsoft;
    const width = w * 0.46;
    const height = (width * img.naturalHeight) / img.naturalWidth;
    ctx.fillStyle = SCREEN_LOOK['2005'].bg;
    ctx.fillRect(w * 0.48, h * 0.1, width + 24, height + 24);
    ctx.drawImage(img, w * 0.48 + 12, h * 0.1 + 12, width, height);
  }
}
