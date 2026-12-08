import type { EraId } from '../content/types.ts';

export interface EraBase {
  id: EraId;
  /** 0 is night, 1 is full daylight. */
  daylight: number;
}

export type City = 'modena' | 'dublin' | 'milan';
export type Sky = 'night' | 'dusk' | 'rain' | 'evening' | 'day';
export type Desk = 'crt' | 'lcd' | 'laptop' | 'dual' | 'superwide';
export type Prop =
  'cd-box' | 'mug' | 'coffee' | 'ticket-bonn' | 'plant' | 'plant-grown' | 'headphones';

export interface EraSpec extends EraBase {
  city: City;
  sky: Sky;
  desk: Desk;
  props: readonly Prop[];
  books: number;
  /** The music started in 2007: no synth on the desk before that. */
  synth: boolean;
}

export const ERAS: readonly EraSpec[] = [
  {
    id: '2005',
    daylight: 0,
    city: 'modena',
    sky: 'night',
    desk: 'crt',
    props: ['cd-box', 'mug'],
    books: 5,
    synth: false,
  },
  {
    // DJ Emulator: the same CRT, and the first synth on the desk.
    id: '2007',
    daylight: 0.05,
    city: 'modena',
    sky: 'night',
    desk: 'crt',
    // The CD box from 2005 makes room for the synth.
    props: ['mug', 'headphones'],
    books: 4,
    synth: true,
  },
  {
    id: '2010',
    daylight: 0.15,
    city: 'modena',
    sky: 'dusk',
    desk: 'lcd',
    props: ['mug'],
    books: 6,
    synth: true,
  },
  {
    id: '2015',
    daylight: 0.25,
    city: 'dublin',
    sky: 'rain',
    desk: 'laptop',
    props: ['coffee', 'plant'],
    books: 7,
    synth: true,
  },
  {
    id: '2017',
    daylight: 0.45,
    city: 'milan',
    sky: 'dusk',
    desk: 'dual',
    props: ['mug', 'plant', 'headphones'],
    books: 8,
    synth: true,
  },
  {
    id: '2023',
    daylight: 0.6,
    city: 'milan',
    sky: 'evening',
    desk: 'superwide',
    props: ['mug', 'plant', 'ticket-bonn', 'headphones'],
    books: 9,
    synth: true,
  },
  {
    // Music again: a night at the desk with the synth and the headphones.
    id: '2025',
    daylight: 0.1,
    city: 'milan',
    sky: 'night',
    desk: 'superwide',
    props: ['mug', 'plant-grown', 'headphones'],
    books: 10,
    synth: true,
  },
  {
    id: '2026',
    daylight: 1,
    city: 'milan',
    sky: 'day',
    desk: 'superwide',
    props: ['mug', 'plant-grown', 'headphones'],
    books: 10,
    synth: true,
  },
];

export function eraSpec(id: EraId): EraSpec {
  const spec = ERAS.find((e) => e.id === id);
  if (!spec) throw new Error(`unknown era ${id}`);
  return spec;
}

/** The story is read from today back to the first desk. */
export const READING_ORDER: readonly EraId[] = [...ERAS].reverse().map((e) => e.id);

/** How far around a chapter boundary the room takes to turn into the next era, in chapters. */
const BLEND_WINDOW = 0.15;

const smoothstep = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

/**
 * Which eras the room shows at a reading position: the chapter index plus how far through it the
 * reader is. Fully one era while a chapter is read, turning into the next around the boundary.
 */
export function blendAt(position: number): { from: EraId; to: EraId; k: number } {
  const last = READING_ORDER.length - 1;
  const p = Math.min(READING_ORDER.length - 1e-6, Math.max(0, position));
  const boundary = Math.round(p);
  if (boundary >= 1 && boundary <= last && Math.abs(p - boundary) < BLEND_WINDOW) {
    const k = smoothstep((p - (boundary - BLEND_WINDOW)) / (2 * BLEND_WINDOW));
    return { from: READING_ORDER[boundary - 1]!, to: READING_ORDER[boundary]!, k };
  }
  const era = READING_ORDER[Math.min(last, Math.floor(p))]!;
  return { from: era, to: era, k: 0 };
}
