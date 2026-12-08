export type FocusMode = 'page' | 'screen' | 'synth';
export type KeyRoute = 'type' | 'note' | 'page' | 'release';

export interface KeyLike {
  key: string;
  code: string;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
}

/** Who a key press belongs to. Browser shortcuts always stay with the browser. */
export function routeKey(mode: FocusMode, e: KeyLike): KeyRoute {
  if (mode === 'page') return 'page';
  if (e.key === 'Escape' || e.key === 'Tab') return 'release';
  if (e.ctrlKey || e.metaKey || e.altKey) return 'page';
  return mode === 'screen' ? 'type' : 'note';
}
