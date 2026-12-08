/** How far the first screen has scrolled away: 0 at the top of the page, 1 once it is gone. */
export function versusProgress(scrollY: number, height: number): number {
  return Math.min(1, Math.max(0, scrollY / Math.max(1, height)));
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/**
 * The hand-off in two phases, never a fade: over the first 40% of the scroll the diagonal cut
 * straightens onto the room's edge; over the rest the dark panel wipes off to the right.
 */
export function introPhases(t: number): { straighten: number; wipe: number } {
  return { straighten: clamp01(t / 0.4), wipe: clamp01((t - 0.4) / 0.6) };
}

/** Slow out of the start, slow into the end. */
const ease = (t: number) => t * t * (3 - 2 * t);

interface Options {
  reduced: boolean;
  schedule: (run: () => void) => void;
}

/**
 * Sets the two phases on the story (`--a`, `--b`) for its styles to follow, and marks the story
 * once the panel is gone so it stops taking clicks. Only the reader's scrolling moves it; with
 * reduced motion it switches at once.
 */
export function initVersus(
  doc: Document,
  options: Options = {
    reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
    schedule: (run) => requestAnimationFrame(run),
  },
): void {
  const story = doc.querySelector<HTMLElement>('.story');
  const first = doc.querySelector<HTMLElement>('.intro-dev');
  if (!story || !first) return;
  let queued = false;
  // What was last written. A write that changes nothing still restyles every element in the
  // story, on every scroll step: past the hand-off, scrolling on writes nothing.
  let written = { a: '', b: '', done: false };
  const update = () => {
    queued = false;
    // Finished a little before the first screen has fully gone, so landing on the next heading
    // (which the browser stops just short of) never leaves a sliver of the panel behind.
    const t = versusProgress(window.scrollY, first.offsetHeight * 0.85);
    const { straighten, wipe } = options.reduced
      ? { straighten: t < 0.5 ? 0 : 1, wipe: t < 0.5 ? 0 : 1 }
      : introPhases(t);
    const next = { a: ease(straighten).toFixed(3), b: ease(wipe).toFixed(3), done: wipe >= 0.999 };
    if (next.a !== written.a) story.style.setProperty('--a', next.a);
    if (next.b !== written.b) story.style.setProperty('--b', next.b);
    if (next.done !== written.done) story.toggleAttribute('data-intro-done', next.done);
    written = next;
  };
  addEventListener(
    'scroll',
    () => {
      if (queued) return;
      queued = true;
      options.schedule(update);
    },
    { passive: true },
  );
  update();
}
