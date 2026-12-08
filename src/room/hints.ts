/** The room's hints, named by the action they explain. */
export type Hint = 'look' | 'type' | 'play';

const KEY = 'room-learned';

function learned(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(KEY) ?? '[]') as string[]);
  } catch {
    return new Set();
  }
}

/** Hides the hints for what this visitor has already done, here or on an earlier visit. */
export function initHints(stage: HTMLElement): void {
  for (const name of learned()) {
    const el = stage.querySelector<HTMLElement>(`[data-hint="${name}"]`);
    if (el) el.hidden = true;
  }
}

/** The visitor has just done what a hint explains: it goes, and is remembered. */
export function learn(stage: HTMLElement, name: Hint): void {
  const el = stage.querySelector<HTMLElement>(`[data-hint="${name}"]`);
  if (!el || el.hidden) return;
  el.hidden = true;
  const set = learned();
  set.add(name);
  try {
    localStorage.setItem(KEY, JSON.stringify([...set]));
  } catch {
    // Storage can be off: then it is only gone for this visit.
  }
}
