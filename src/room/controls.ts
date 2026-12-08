import { applyTheme } from '../client/theme.ts';
import { learn } from './hints.ts';
import type { Mounted } from './index.ts';
import { type FocusMode, routeKey } from './focus.ts';
import type { Part } from './layout.ts';
import { drawShell } from './screen.ts';
import { lostLines } from './paint.ts';
import { type Effect, type Shell, type ShellData, createShell, homeOf } from './shell.ts';

export interface SynthHooks {
  /** A synth key was clicked or a note key pressed. */
  note(note: number | null, code: string | null, down: boolean): void;
  play(): void;
}

/** Clicking the screen types on it; clicking the synth plays it; Escape gives the keyboard back. */
export function attachControls(mounted: Mounted, stage: HTMLElement, synth: SynthHooks): void {
  const { room } = mounted;
  const dataEl = document.getElementById('shell-data');
  const data = dataEl ? (JSON.parse(dataEl.textContent ?? '{}') as ShellData) : null;
  if (!data) return;
  const hint = stage.querySelector<HTMLElement>('.stage-note .mode');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let mode: FocusMode = 'page';
  // On the 404 the shell opens with the error for this address, still on screen above the prompt.
  const intro = data.lost ? lostLines(location.pathname) : [];
  let shell: Shell = createShell(data, room.era, undefined, intro);
  let shellEra = room.era;
  let blink = 0;

  const keyParts = new Map<string, Part>();
  mounted.onKeyParts((parts) => {
    keyParts.clear();
    for (const p of parts) if (p.keyCode) keyParts.set(p.keyCode, p);
  });

  const redraw = () => {
    const ctx = room.screenCanvas.getContext('2d');
    if (!ctx) return;
    if (shellEra !== room.era) {
      shell = createShell(data, room.era, undefined, intro);
      shellEra = room.era;
    }
    drawShell(ctx, shell, room.era, blink % 2 === 0);
    room.screenChanged();
  };

  const setMode = (next: FocusMode) => {
    mode = next;
    if (next === 'screen') learn(stage, 'type');
    room.ownScreen(next === 'screen');
    if (hint)
      hint.textContent =
        next === 'screen'
          ? (stage.dataset.hintTyping ?? '')
          : next === 'synth'
            ? (stage.dataset.hintPlaying ?? '')
            : '';
    if (next === 'screen') redraw();
  };

  setInterval(() => {
    if (mode !== 'screen') return;
    blink += 1;
    redraw();
  }, 530);

  const apply = (effects: Effect[]) => {
    for (const effect of effects) {
      if (effect.kind === 'scroll') {
        setMode('page');
        const target = document.querySelector(effect.to);
        // Off the home page (the 404), the section is on the home page: go there.
        if (target)
          target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
        else location.href = `${homeOf(data.lang)}${effect.to}`;
      } else if (effect.kind === 'go') {
        location.href = effect.url;
      } else if (effect.kind === 'theme') {
        applyTheme(effect.to, document.documentElement, document.querySelector('button.theme'));
      } else if (effect.kind === 'lang') {
        const link = document.querySelector<HTMLAnchorElement>(`.nav a[hreflang="${effect.to}"]`);
        if (link) location.href = link.href;
      } else if (effect.kind === 'open') {
        window.open(effect.url, '_blank', 'noopener');
      } else if (effect.kind === 'play') {
        synth.play();
      }
    }
  };

  mounted.onPick((part) => {
    if (part.role === 'screen' || part.role === 'key' || part.role === 'keyboard')
      setMode('screen');
    else if (part.role === 'synth-key' || part.role === 'synth') {
      setMode('synth');
      if (part.note !== undefined) {
        synth.note(part.note, null, true);
        room.press(part, false);
      }
    } else if (part.role !== 'lamp') setMode('page');
  });

  // A click anywhere off the canvas hands the keyboard back to the page.
  addEventListener('pointerdown', (e) => {
    const inRoom =
      e.target instanceof Node && (stage.contains(e.target) || e.target === mounted.canvas);
    if (mode !== 'page' && !inRoom) setMode('page');
  });

  addEventListener('keydown', (e) => {
    const route = routeKey(mode, e);
    if (route === 'page') return;
    if (route === 'release') {
      // Handled here: the same Escape does not also close a full-screen room.
      e.preventDefault();
      setMode('page');
      return;
    }
    e.preventDefault();
    if (route === 'type') {
      const part = keyParts.get(e.code);
      if (part) room.press(part, false);
      blink = 0;
      apply(shell.key(e.key));
      if (mode === 'screen') redraw();
    } else {
      if (!e.repeat) synth.note(null, e.code, true);
    }
  });
  addEventListener('keyup', (e) => {
    if (mode === 'synth') synth.note(null, e.code, false);
  });
}
