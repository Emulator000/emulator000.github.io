import type { SynthHooks } from './controls.ts';
import { learn } from './hints.ts';
import type { Mounted } from './index.ts';
import { type Part, roomParts } from './layout.ts';
import { connectMidi } from './midi.ts';
import { Piano, noteForCode } from './piano.ts';
import { roomSpeakers } from './speakers.ts';

/** A short phrase for the shell's `play`: Am, F, C, G as broken chords. */
const DEMO: [number, number][] = [
  [57, 0],
  [60, 0.16],
  [64, 0.32],
  [69, 0.48],
  [53, 0.8],
  [57, 0.96],
  [60, 1.12],
  [65, 1.28],
  [48, 1.6],
  [55, 1.76],
  [60, 1.92],
  [64, 2.08],
  [55, 2.4],
  [59, 2.56],
  [62, 2.72],
  [67, 2.88],
  [71, 3.2],
];

/** The desk synth: the piano sound, its keys moving in the room, a mute switch and MIDI. */
export function createSynth(mounted: Mounted): SynthHooks {
  const { room } = mounted;
  // The notes come out of the desk's own speakers, heard from where the camera is.
  const piano = new Piano({
    baseUrl: '/audio/piano/',
    output: (context) => roomSpeakers(context, room).input,
  });
  const stage = document.querySelector<HTMLElement>('.stage');
  const mute = stage?.querySelector<HTMLButtonElement>('button.mute') ?? null;
  const midi = stage?.querySelector<HTMLButtonElement>('button.midi') ?? null;
  let octave = 0;
  const held = new Map<string, number>();

  const keyFor = (note: number): Part | undefined =>
    roomParts(room.era).find((p) => p.role === 'synth-key' && p.note === note);

  const on = (note: number, velocity = 0.8) => {
    if (stage) learn(stage, 'play');
    void piano.unlock();
    piano.noteOn(note, velocity);
    const part = keyFor(note);
    if (part) room.press(part, true);
    if (mute) mute.hidden = false;
    if (midi && 'requestMIDIAccess' in navigator) midi.hidden = false;
  };
  const off = (note: number) => {
    piano.noteOff(note);
    const part = keyFor(note);
    if (part) room.press(part, false);
  };

  mute?.addEventListener('click', () => {
    const muted = mute.getAttribute('aria-pressed') !== 'true';
    mute.setAttribute('aria-pressed', String(muted));
    const label = mute.querySelector('span') ?? mute;
    label.textContent = (muted ? mute.dataset.unmute : mute.dataset.mute) ?? '';
    piano.setMuted(muted);
  });
  midi?.addEventListener('click', () => {
    void piano.unlock();
    void connectMidi(on, off).then((ok) => {
      if (ok && midi) midi.hidden = true;
    });
  });

  return {
    note(note, code, down) {
      if (code === 'ArrowLeft' || code === 'ArrowRight') {
        if (down) octave = Math.max(-1, Math.min(1, octave + (code === 'ArrowRight' ? 1 : -1)));
        return;
      }
      if (code !== null) {
        if (down) {
          const n = noteForCode(code, octave);
          if (n === null || held.has(code)) return;
          held.set(code, n);
          on(n);
        } else {
          const n = held.get(code);
          if (n === undefined) return;
          held.delete(code);
          off(n);
        }
        return;
      }
      if (note !== null && down) {
        on(note);
        setTimeout(() => off(note), 600);
      }
    },
    play() {
      void piano.unlock();
      for (const [note, at] of DEMO) {
        setTimeout(() => on(note, 0.7), at * 1000);
        setTimeout(() => off(note), at * 1000 + 450);
      }
    },
  };
}
