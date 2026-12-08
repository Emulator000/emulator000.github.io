import type { EraId } from '../content/types.ts';
import { READING_ORDER } from './eras.ts';
import type { Mounted } from './index.ts';
import { FRONT_VIEW } from './layout.ts';
import './full.css';

/** The button's two icons: open out, and fold back. */
const icon = (name: string, d: string) =>
  `<svg class="icon icon-${name}" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
const ICONS =
  icon('expand', 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5') +
  icon('shrink', 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5');

/**
 * The room's full-screen switch. Pressed on the band or on a chapter's box, it moves the live
 * room into that box if it is not there yet, fills the page with it, holds the page still and
 * looks straight at the desk. The same button, or Escape, closes it.
 */
export function attachFull(mounted: Mounted): void {
  const { room, canvas } = mounted;
  const root = document.documentElement;
  let open: { box: HTMLElement; button: HTMLButtonElement } | null = null;

  const label = (button: HTMLButtonElement, full: boolean) => {
    button.setAttribute('aria-pressed', String(full));
    button.setAttribute('aria-label', (full ? button.dataset.off : button.dataset.on) ?? '');
  };
  const close = () => {
    if (!open) return;
    delete open.box.dataset.full;
    label(open.button, false);
    open = null;
    delete root.dataset.roomFull;
    room.setView(null);
    // The page can move again: let the room find its place for where the reader is.
    dispatchEvent(new Event('scroll'));
  };
  const show = (button: HTMLButtonElement) => {
    const box = button.parentElement;
    if (!box) return;
    if (canvas.parentElement !== box) box.insertBefore(canvas, button);
    box.dataset.full = '';
    label(button, true);
    open = { box, button };
    root.dataset.roomFull = '';
    // Never a room halfway between two eras: a chapter's box opens on its own era, the band on
    // whichever era it shows the most of.
    const era = box.closest<HTMLElement>('.chapter')?.dataset.era as EraId | undefined;
    if (era) room.setPosition(READING_ORDER.indexOf(era) + 0.5);
    else room.settle();
    room.setView(FRONT_VIEW);
  };
  // One button on the band, and one on each chapter's box, where phones show the room. The page
  // carries only their words.
  const stage = document.getElementById('room');
  const on = stage?.dataset.labelFull;
  const off = stage?.dataset.labelClose;
  if (!stage || !on || !off) return;
  for (const box of [stage, ...document.querySelectorAll<HTMLElement>('.chapter .scene')]) {
    const button = document.createElement('button');
    button.className = 'expand';
    button.type = 'button';
    button.dataset.on = on;
    button.dataset.off = off;
    button.innerHTML = ICONS;
    label(button, false);
    button.addEventListener('click', () => (open ? close() : show(button)));
    box.append(button);
  }
  addEventListener('keydown', (e) => {
    // An Escape that gave the keyboard back from the screen has done its job already.
    if (e.key === 'Escape' && open && !e.defaultPrevented) close();
  });
}
