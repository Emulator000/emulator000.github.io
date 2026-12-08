import type { StoryProgress } from '../client/story.ts';
import { currentTheme } from '../client/theme.ts';
import type { EraId } from '../content/types.ts';
import { ERAS, READING_ORDER } from './eras.ts';
import { bestHost } from './host.ts';
import { liftHeight, whenLifted } from './desk.ts';
import { SCREEN_LOOK, paintCode, paintDaw, paintLost } from './paint.ts';
import { FRONT_VIEW, type Part, roomParts } from './layout.ts';
import { DRAFT_QUALITY, wantsDraft } from './quality.ts';
import { initHints, learn } from './hints.ts';
import { type RoomHandle, createRoom } from './scene.ts';

declare global {
  interface Window {
    __room?: {
      backend: string;
      ready: boolean;
      readonly lamp: number;
      readonly deskLift: number;
      readonly era: string;
      /** Frames drawn so far. */
      readonly frames: number;
      /** Eras built so far. */
      readonly built: number;
      /** Times the screen has been painted. */
      readonly paints: number;
    };
    __roomDebug?: {
      screenPoint(): { x: number; y: number } | null;
      partPoint(id: string): { x: number; y: number } | null;
      pick(x: number, y: number): string | null;
      at(position: number): void;
    };
  }
}

export interface Mounted {
  room: RoomHandle;
  /** The room's canvas: in its band, or on phones in the chapter being read. */
  canvas: HTMLCanvasElement;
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
  // The 404 page shows today's desk straight on, its screen showing the error for this address.
  const lost = stage.dataset.screen === '404';
  let room: RoomHandle;
  // The rest of the room's script comes down beside its start, not after it.
  const extras = stillEra
    ? null
    : Promise.all([import('./controls.ts'), import('./synth.ts'), import('./full.ts')]);
  // Its start is the heaviest moment it has: never in the middle of a scroll.
  await scrollPause();
  try {
    room = await createRoom(canvas, {
      still: stillEra,
      quality: wantsDraft(location.search, () => localStorage) ? DRAFT_QUALITY : undefined,
      view: lost ? FRONT_VIEW : undefined,
      screenMoves: lost ? () => true : undefined,
      paintScreen: lost
        ? (ctx, _era, t) => paintLost(ctx, location.pathname, t)
        : (ctx, era, t) => paintEraScreen(ctx, era, pictures, t),
      onPick: (part) => listeners.forEach((listener) => listener(part)),
      onLook: () => learn(stage, 'look'),
      // Between two eras the room is half one, half the other: no full screen then.
      onBlend: (blending) => stage.toggleAttribute('data-blending', blending),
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
  // On phones the one live room moves into the chapter being read and shows that chapter's
  // desk; the chapter's picture stays underneath, so no box is ever empty. Back at the top, the
  // room returns to its band.
  const phone = matchMedia('(max-width: 640px)');
  const scenes = [...document.querySelectorAll<HTMLElement>('.chapter .scene')];
  let hosted: HTMLElement | null = null;
  const chapterPosition = (scene: HTMLElement) => {
    const era = scene.closest<HTMLElement>('.chapter')?.dataset.era as EraId | undefined;
    return era ? READING_ORDER.indexOf(era) + 0.5 : 0;
  };
  let storyPosition = 0;
  const place = () => {
    // A room filling the page stays where it is until it is closed.
    if (document.documentElement.hasAttribute('data-room-full')) return;
    const index =
      phone.matches && !stillEra
        ? bestHost(
            scenes.map((s) => s.getBoundingClientRect()),
            innerHeight,
          )
        : -1;
    const host = index >= 0 ? scenes[index]! : null;
    if (host === hosted) return;
    if (host) host.append(canvas);
    else stage.prepend(canvas);
    hosted = host;
    room.setPosition(host ? chapterPosition(host) : storyPosition);
  };
  if (!stillEra) {
    addEventListener('story:progress', (e) => {
      storyPosition = (e as CustomEvent<StoryProgress>).detail.position;
      if (!hosted) room.setPosition(storyPosition);
    });
    dispatchEvent(new Event('story:ask'));
    let queued = false;
    const schedule = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        place();
      });
    };
    addEventListener('scroll', schedule, { passive: true });
    // While the page scrolls the room holds its frame, and draws again once it stops.
    let settling: ReturnType<typeof setTimeout> | undefined;
    addEventListener(
      'scroll',
      () => {
        room.hold(true);
        clearTimeout(settling);
        settling = setTimeout(() => room.hold(false), 150);
      },
      { passive: true },
    );
    addEventListener('resize', schedule);
    phone.addEventListener('change', schedule);
  } else {
    stage.dataset.still = '';
  }

  // Draw only while the room's canvas is on screen, wherever it sits, and the tab is visible.
  let onScreen = true;
  const sync = () =>
    onScreen && document.visibilityState === 'visible' ? room.resume() : room.pause();
  new IntersectionObserver(([entry]) => {
    onScreen = entry?.isIntersecting ?? true;
    sync();
  }).observe(canvas);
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
          const parts = roomParts(room.era);
          const part = parts.find((p) => p.id === id);
          // Where it is now: a part on a raised desk has gone up with it.
          const lift = part && whenLifted(part, parts) === 'rise' ? liftHeight(room.deskLift) : 0;
          return part
            ? room.project([part.center[0], part.center[1] + part.half[1] + lift, part.center[2]])
            : null;
        },
        pick: (x: number, y: number) => room.pickAtPage(x, y)?.id ?? null,
        at: (position: number) => room.setPosition(position),
      };
      window.__room = {
        backend: room.backend,
        ready: true,
        get lamp() {
          return room.lamp;
        },
        get deskLift() {
          return room.deskLift;
        },
        get era() {
          return room.era;
        },
        get frames() {
          return room.drawn;
        },
        get built() {
          return room.built;
        },
        get paints() {
          return room.paints;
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
    canvas,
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
  if (extras) {
    const [{ attachControls }, { createSynth }, { attachFull }] = await extras;
    attachControls(mounted, stage, createSynth(mounted));
    attachFull(mounted);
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

/** Resolves once the page has not scrolled for a moment. */
function scrollPause(quiet = 150): Promise<void> {
  return new Promise((done) => {
    const finish = () => {
      removeEventListener('scroll', wait);
      done();
    };
    let timer = setTimeout(finish, quiet);
    function wait() {
      clearTimeout(timer);
      timer = setTimeout(finish, quiet);
    }
    addEventListener('scroll', wait, { passive: true });
  });
}
