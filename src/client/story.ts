import type { EraId } from '../content/types.ts';

export interface StoryProgress {
  progress: number;
  era: EraId;
  /** Index of the chapter being read plus how far through it, measured at mid-screen. */
  position: number;
}

/** Tracks the reader through the story band: era colours, the year rail, the big year, and an event. */
export function initStory(doc: Document): void {
  const band = doc.querySelector<HTMLElement>('.story');
  if (!band) return;
  const chapters = [...band.querySelectorAll<HTMLElement>('.chapter[data-era]')];
  const railLinks = [...band.querySelectorAll<HTMLAnchorElement>('.rail a')];
  const digits = [...band.querySelectorAll<HTMLElement>('.bigyear span')];
  const nav = doc.querySelector<HTMLElement>('header.nav');
  let shownEra: EraId | null = null;
  let queued = false;

  const update = () => {
    queued = false;
    const rect = band.getBoundingClientRect();
    const view = doc.defaultView?.innerHeight ?? 800;
    const span = Math.max(1, rect.height - view);
    const progress = Math.min(1, Math.max(0, -rect.top / span));
    // The active chapter is the last one whose top has passed the middle of the screen.
    let era: EraId = (chapters[0]?.dataset.era as EraId | undefined) ?? '2026';
    let position = -1;
    // Where the reader's eyes are: mid-screen, or mid-text when the room covers the top (phones).
    const stageBox = band.querySelector('.stage')?.getBoundingClientRect();
    const width = doc.defaultView?.innerWidth ?? 1024;
    const mid =
      stageBox && stageBox.width > width * 0.9 && stageBox.top <= 1
        ? (Math.max(0, stageBox.bottom) + view) / 2
        : view * 0.5;
    chapters.forEach((chapter, i) => {
      const box = chapter.getBoundingClientRect();
      if (i === 0 && box.top >= mid) position = (mid - box.top) / Math.max(1, box.height);
      if (box.top < mid) {
        era = chapter.dataset.era as EraId;
        position = i + (mid - box.top) / Math.max(1, box.height);
      }
    });
    // The menu wears the chapter's colours while it sits on the story, and the page's after.
    // Written only when it changes: rewriting the same value still restyles the menu.
    if (nav) {
      const wear = rect.bottom > nav.offsetHeight ? era : undefined;
      if (nav.dataset.era !== wear) {
        if (wear) nav.dataset.era = wear;
        else delete nav.dataset.era;
      }
    }
    if (era !== shownEra) {
      shownEra = era;
      band.dataset.era = era;
      for (const link of railLinks) {
        if (link.hash === `#y${era}`) link.setAttribute('aria-current', 'step');
        else link.removeAttribute('aria-current');
      }
      [...era].forEach((digit, i) => {
        const el = digits[i];
        if (el) el.style.transform = `translateY(${-Number(digit) * 10}%)`;
      });
    }
    window.dispatchEvent(
      new CustomEvent<StoryProgress>('story:progress', { detail: { progress, era, position } }),
    );
  };

  const schedule = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  };
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', schedule);
  // The room loads later than the page: once it listens it asks where the reader is, at once.
  // After a refresh the browser has put the page back where it was before the room was there.
  addEventListener('story:ask', update);
  update();
}
