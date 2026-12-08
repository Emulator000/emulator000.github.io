/** The key the avatar file is scrambled with: enough that it is not an image on disk. */
const KEY = new TextEncoder().encode('drift-room-2026');

export function unscramble(bytes: Uint8Array): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(new ArrayBuffer(bytes.length));
  for (let i = 0; i < bytes.length; i += 1) out[i] = bytes[i]! ^ KEY[i % KEY.length]!;
  return out;
}

/** Paints the avatar into every canvas that shows it, once each comes near the screen. */
export function initMusic(doc: Document): void {
  for (const canvas of doc.querySelectorAll<HTMLCanvasElement>('canvas[data-src]'))
    paintWhenNear(canvas);
}

function paintWhenNear(canvas: HTMLCanvasElement): void {
  const paint = async () => {
    try {
      const response = await fetch(canvas.dataset.src ?? '');
      const bytes = unscramble(new Uint8Array(await response.arrayBuffer()));
      const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/webp' }));
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      canvas.dataset.ready = '';
    } catch {
      // Without the picture the section still reads; the canvas keeps its plain background.
    }
  };
  const seen = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      seen.disconnect();
      void paint();
    },
    { rootMargin: '600px' },
  );
  seen.observe(canvas);
}

/** The set loop is motion and almost a megabyte: only when both are welcome. */
export function shouldPlayLoop(env: {
  reduced: boolean;
  saveData: boolean;
  slow: boolean;
}): boolean {
  return !env.reduced && !env.saveData && !env.slow;
}

/**
 * The set behind the producer: a scrambled file turned back into a video in the page, so nothing
 * a crawler can index. It loads after the page, fades in once it plays, and rests once the panel
 * has lifted off the room.
 */
/**
 * The set's sound: off until the visitor turns it on. The switch shows once the loop is playing,
 * since there is nothing to hear before that.
 */
export function initSound(video: HTMLVideoElement): void {
  const button = video.parentElement?.querySelector<HTMLButtonElement>('button.sound');
  if (!button) return;
  video.muted = true;
  video.addEventListener('playing', () => (button.hidden = false), { once: true });
  button.addEventListener('click', () => {
    video.muted = !video.muted;
    const on = !video.muted;
    button.setAttribute('aria-pressed', String(on));
    button.setAttribute('aria-label', (on ? button.dataset.off : button.dataset.on) ?? '');
  });
}

export function initLoops(doc: Document): void {
  const connection = (
    navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }
  ).connection;
  const env = {
    reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
    saveData: connection?.saveData === true,
    slow: ['slow-2g', '2g', '3g'].includes(connection?.effectiveType ?? ''),
  };
  if (!shouldPlayLoop(env)) return;
  const story = doc.querySelector<HTMLElement>('.story');
  for (const video of doc.querySelectorAll<HTMLVideoElement>('video[data-src]')) {
    initSound(video);
    const start = async () => {
      try {
        const response = await fetch(video.dataset.src ?? '');
        const bytes = unscramble(new Uint8Array(await response.arrayBuffer()));
        video.src = URL.createObjectURL(new Blob([bytes], { type: 'video/mp4' }));
        video.addEventListener('playing', () => (video.dataset.ready = ''), { once: true });
        await video.play();
      } catch {
        // Without the loop the panel keeps its plain dark: nothing is missing from the page.
      }
    };
    const loaded = () => setTimeout(() => void start(), 400);
    if (doc.readyState === 'complete') loaded();
    else addEventListener('load', loaded, { once: true });
    addEventListener(
      'scroll',
      () => {
        if (!video.src) return;
        if (story?.hasAttribute('data-intro-done')) video.pause();
        else if (video.paused) void video.play().catch(() => {});
      },
      { passive: true },
    );
  }
}
