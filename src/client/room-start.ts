/**
 * When the room starts loading. It is a megabyte of script and a busy start, so it waits until it
 * is about to be seen: at the top of the home page the intro panel covers it, and the first
 * scroll or touch starts it. Where it can already be seen it starts at once: a page opened partway
 * down or at a chapter, the 404 with no panel over it, a still render, a test session.
 */
export function startsAtOnce(page: {
  scrollY: number;
  covered: boolean;
  search: string;
  hash: string;
}): boolean {
  if (!page.covered || page.scrollY > 0 || page.hash) return true;
  const params = new URLSearchParams(page.search);
  return params.has('still') || params.has('debug');
}

/** What counts as the visitor moving on: any of these starts the room. */
export const INTENT_EVENTS = ['scroll', 'wheel', 'touchstart', 'pointerdown', 'keydown'] as const;
