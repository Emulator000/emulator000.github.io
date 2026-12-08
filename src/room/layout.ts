import type { EraId } from '../content/types.ts';
import { eraSpec } from './eras.ts';

export type Vec3 = [number, number, number];

export type PartRole =
  | 'screen'
  | 'screen-side'
  | 'synth'
  | 'synth-key'
  | 'keyboard'
  | 'key'
  | 'lamp'
  | 'window'
  | 'rgb'
  | 'desk-button';

/** One box of the room. Metres, y up, the back wall at z = 0 and the left wall at x = 0. */
export interface Part {
  id: string;
  center: Vec3;
  half: Vec3;
  color: string;
  role?: PartRole;
  /** MIDI note of a synth key. */
  note?: number;
  /** KeyboardEvent.code of a computer key. */
  keyCode?: string;
  /** Glows by itself (screens, lamp shade, window). */
  emissive?: number;
  /** Bent along an arc of this radius, in metres, its edges towards the viewer (+z). */
  curve?: number;
}

/** How far forward a point of a curved part comes, `x` metres from its middle, on an arc of `radius`. */
export function arcOffset(x: number, radius: number): number {
  return radius - Math.sqrt(radius * radius - x * x);
}

export const DESK_TOP = 0.75;

/** Where the camera rests: what it looks at, and from which angle and distance. */
export const CAMERA = {
  target: [1.72, DESK_TOP + 0.34, 0.6] as Vec3,
  yaw: 0.58,
  pitch: 0.4,
  distance: 5.1,
} as const;

/** Straight in front of the desk, a little above it: the 404 page's view of today's room. */
export const FRONT_VIEW = {
  target: [1.9, DESK_TOP + 0.36, 0.35] as Vec3,
  yaw: 0,
  pitch: 0.14,
  distance: 3,
  // The back wall is 4 m wide: on a wide frame the camera comes closer so only wall shows.
  // ...and on a tall one it steps back until the desk, 1.1 m either side, fits.
  fit: { halfWidth: 2, wallZ: 0, subject: 1.1 },
} as const;

/** The camera's position at rest. */
export function cameraAt(): Vec3 {
  const { target, yaw, pitch, distance } = CAMERA;
  return [
    target[0] + Math.sin(yaw) * Math.cos(pitch) * distance,
    target[1] + Math.sin(pitch) * distance,
    target[2] + Math.cos(yaw) * Math.cos(pitch) * distance,
  ];
}

const WOOD = '#6d5444';
const WOOD_DARK = '#574234';
const BEIGE = '#d6d0c4';
const BEIGE_DARK = '#c8c3b8';
const GRAPHITE = '#2f3034';
const SYNTH = '#33313a';
const KEY_WHITE = '#efeae0';
const KEY_BLACK = '#1b1a20';

const box = (
  id: string,
  center: Vec3,
  half: Vec3,
  color: string,
  extra: Partial<Part> = {},
): Part => ({ id, center, half, color, ...extra });

/** A box standing on the desk: x and z are its middle, y is measured up from the desk top. */
const onDesk = (
  id: string,
  x: number,
  z: number,
  half: Vec3,
  color: string,
  extra: Partial<Part> = {},
) => box(id, [x, DESK_TOP + half[1], z], half, color, extra);

/**
 * The desk itself: wood and four legs until 2023, then a standing desk, a dark top on two
 * columns with feet, a beam under the top and the height panel at the front.
 */
function desk(standing: boolean): Part[] {
  if (!standing)
    return [
      box('desk-top', [1.8, DESK_TOP - 0.015, 0.5], [0.85, 0.015, 0.38], WOOD),
      ...[
        [1.0, 0.17],
        [2.6, 0.17],
        [1.0, 0.83],
        [2.6, 0.83],
      ].map(([x, z], i) =>
        box(
          `desk-leg-${i}`,
          [x!, (DESK_TOP - 0.03) / 2, z!],
          [0.025, (DESK_TOP - 0.03) / 2, 0.025],
          WOOD_DARK,
        ),
      ),
    ];
  const column = (DESK_TOP - 0.06) / 2;
  return [
    box('desk-top', [1.85, DESK_TOP - 0.015, 0.5], [1.0, 0.015, 0.38], '#1f2024'),
    ...[1.1, 2.6].flatMap((x, i) => [
      box(`desk-column-${i}`, [x, 0.03 + column, 0.5], [0.035, column, 0.05], '#141518'),
      box(`desk-foot-${i}`, [x, 0.015, 0.5], [0.035, 0.015, 0.34], '#141518'),
    ]),
    box('desk-beam', [1.85, DESK_TOP - 0.05, 0.5], [0.72, 0.02, 0.02], '#141518'),
    box('desk-panel', [2.45, DESK_TOP - 0.042, 0.86], [0.055, 0.012, 0.02], '#2b2d33', {
      role: 'desk-button',
    }),
    box('desk-panel-display', [2.45, DESK_TOP - 0.042, 0.881], [0.022, 0.006, 0.0015], '#4aa3ff', {
      role: 'desk-button',
      emissive: 1,
    }),
  ];
}

function room(): Part[] {
  return [
    box('floor', [2, -0.02, 1.6], [2, 0.02, 1.6], '#8c7b6a'),
    box('wall-back', [2, 1.4, -0.05], [2, 1.4, 0.05], '#cfc9bf'),
    box('wall-left', [-0.05, 1.4, 1.6], [0.05, 1.4, 1.6], '#c4bdb2'),
    box('rug', [2.1, 0.002, 1.7], [1.2, 0.002, 0.8], '#7a5e6e'),
    box('window-frame', [1.05, 1.78, 0.015], [0.62, 0.48, 0.015], '#e9e4da'),
    box('window', [1.05, 1.78, 0.035], [0.56, 0.42, 0.005], '#1a2240', {
      role: 'window',
      emissive: 1,
    }),
    box('chair-seat', [1.6, 0.46, 1.25], [0.24, 0.03, 0.24], '#3c3a44'),
    box('chair-back', [1.6, 0.78, 1.47], [0.24, 0.29, 0.025], '#3c3a44'),
    box('chair-stem', [1.6, 0.25, 1.25], [0.025, 0.19, 0.025], '#2a2930'),
    // A four-arm base with a wheel at the end of each arm.
    ...(
      [
        [0.15, 0],
        [-0.15, 0],
        [0, 0.15],
        [0, -0.15],
      ] as const
    ).flatMap(([dx, dz], i) => [
      box(
        `chair-arm-${i}`,
        [1.6 + dx / 2, 0.06, 1.25 + dz / 2],
        [Math.abs(dx) / 2 || 0.018, 0.015, Math.abs(dz) / 2 || 0.018],
        '#2a2930',
      ),
      box(`chair-wheel-${i}`, [1.6 + dx, 0.022, 1.25 + dz], [0.022, 0.022, 0.022], '#1b1a20'),
    ]),
    box('shelf', [0.12, 1.72, 0.8], [0.12, 0.012, 0.6], '#5b4a3f'),
  ];
}

const BOOK_COLORS = [
  '#7a8f7e',
  '#c9a15a',
  '#8a5a5a',
  '#5d6f8c',
  '#b9b3a6',
  '#c26a3d',
  '#4f6b63',
  '#a1887f',
  '#6f5f8c',
  '#d6c27a',
];

function books(count: number): Part[] {
  const parts: Part[] = [];
  let z = 0.28;
  for (let i = 0; i < count; i += 1) {
    const height = 0.17 + ((i * 37) % 7) * 0.012;
    const width = 0.025 + ((i * 13) % 3) * 0.006;
    parts.push(
      box(
        `book-${i}`,
        [0.12, 1.732 + height / 2, z + width],
        [0.09, height / 2, width],
        BOOK_COLORS[i % BOOK_COLORS.length]!,
      ),
    );
    z += width * 2 + 0.006;
  }
  return parts;
}

/** Two octaves from C3 to C5 on the synth: white keys in a row, black keys raised above them. */
function synth(x: number, z: number): Part[] {
  const whiteHalf: Vec3 = [0.0105, 0.006, 0.05];
  const blackHalf: Vec3 = [0.0065, 0.005, 0.03];
  const parts: Part[] = [onDesk('synth', x, z, [0.2, 0.025, 0.09], SYNTH, { role: 'synth' })];
  const top = DESK_TOP + 0.05;
  const left = x - 0.17;
  let white = 0;
  for (let note = 48; note <= 72; note += 1) {
    const pc = note % 12;
    const isBlack = [1, 3, 6, 8, 10].includes(pc);
    if (isBlack) {
      const cx = left + white * 0.0224 - 0.0112;
      parts.push(
        box(
          `synth-key-${note}`,
          [cx, top + 0.013 + blackHalf[1], z + 0.005],
          blackHalf,
          KEY_BLACK,
          { role: 'synth-key', note },
        ),
      );
    } else {
      const cx = left + white * 0.0224;
      parts.push(
        box(`synth-key-${note}`, [cx, top + whiteHalf[1], z + 0.025], whiteHalf, KEY_WHITE, {
          role: 'synth-key',
          note,
        }),
      );
      white += 1;
    }
  }
  // A row of small pads along the back edge.
  for (let i = 0; i < 8; i += 1) {
    parts.push(
      box(
        `synth-pad-${i}`,
        [left + 0.01 + i * 0.045, top + 0.004, z - 0.055],
        [0.016, 0.004, 0.016],
        ['#e8a33d', '#7fb79a', '#d9d4ca'][i % 3]!,
      ),
    );
  }
  return parts;
}

const ROWS = ['1234567890', 'QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

/** A computer keyboard with keys that know their KeyboardEvent.code. */
function keyboard(x: number, z: number, color: string, keyColor: string): Part[] {
  // Deep enough for four rows and the space bar, centred under them.
  const parts: Part[] = [
    onDesk('keyboard', x, z + 0.006, [0.2, 0.008, 0.085], color, { role: 'keyboard' }),
  ];
  const top = DESK_TOP + 0.016;
  const pitch = 0.034;
  const keyHalf: Vec3 = [0.0145, 0.005, 0.0135];
  ROWS.forEach((row, r) => {
    const offset = [0, 0.01, 0.018, 0.03][r]!;
    [...row].forEach((ch, c) => {
      const code = /\d/.test(ch) ? `Digit${ch}` : `Key${ch}`;
      parts.push(
        box(
          `key-${code}`,
          [x - 0.19 + offset + c * pitch + keyHalf[0], top + keyHalf[1], z - 0.054 + r * 0.03],
          keyHalf,
          keyColor,
          { role: 'key', keyCode: code },
        ),
      );
    });
  });
  parts.push(
    box(
      'key-Backspace',
      [x + 0.165, top + keyHalf[1], z - 0.054],
      [0.028, keyHalf[1], keyHalf[2]],
      keyColor,
      { role: 'key', keyCode: 'Backspace' },
    ),
  );
  parts.push(
    box(
      'key-Enter',
      [x + 0.17, top + keyHalf[1], z - 0.024 + 0.015],
      [0.024, keyHalf[1], 0.028],
      keyColor,
      { role: 'key', keyCode: 'Enter' },
    ),
  );
  parts.push(
    box(
      'key-Space',
      [x - 0.01, top + keyHalf[1], z + 0.066],
      [0.1, keyHalf[1], keyHalf[2]],
      keyColor,
      { role: 'key', keyCode: 'Space' },
    ),
  );
  return parts;
}

function computer(desk: ReturnType<typeof eraSpec>['desk']): Part[] {
  switch (desk) {
    case 'crt':
      return [
        onDesk('monitor', 1.55, 0.36, [0.22, 0.2, 0.2], BEIGE),
        box('screen', [1.55, DESK_TOP + 0.21, 0.565], [0.17, 0.13, 0.004], '#0f2a28', {
          role: 'screen',
          emissive: 1,
        }),
        box('tower', [2.45, 0.24, 0.45], [0.09, 0.24, 0.22], BEIGE_DARK),
        ...keyboard(1.55, 0.74, '#cfc9bd', '#e7e2d6'),
      ];
    case 'lcd':
      return [
        onDesk('monitor-foot', 1.55, 0.3, [0.09, 0.006, 0.07], GRAPHITE),
        onDesk('monitor-arm', 1.55, 0.27, [0.02, 0.12, 0.015], GRAPHITE),
        box('monitor', [1.55, DESK_TOP + 0.31, 0.29], [0.24, 0.16, 0.02], '#202126'),
        box('screen', [1.55, DESK_TOP + 0.31, 0.3105], [0.225, 0.145, 0.0015], '#101418', {
          role: 'screen',
          emissive: 1,
        }),
        box('tower', [2.45, 0.24, 0.45], [0.09, 0.24, 0.22], '#2a2b30'),
        ...keyboard(1.55, 0.72, '#2a2b30', '#3a3b41'),
      ];
    case 'laptop':
      return [
        onDesk('laptop-base', 1.55, 0.6, [0.17, 0.008, 0.12], '#b7bcc4'),
        box('laptop-lid', [1.55, DESK_TOP + 0.13, 0.475], [0.17, 0.115, 0.006], '#9aa0a8'),
        box('screen', [1.55, DESK_TOP + 0.13, 0.482], [0.155, 0.1, 0.0015], '#1f2430', {
          role: 'screen',
          emissive: 1,
        }),
        // The desktop layout, scaled down whole (spacing and keys) to fit inside the base.
        ...keyboard(1.55, 0.6, '#b7bcc4', '#d5d9de')
          .filter((p) => p.role === 'key')
          .map((k) => ({
            ...k,
            center: [1.55 + (k.center[0] - 1.55) * 0.8, DESK_TOP + 0.02, k.center[2]] as Vec3,
            half: [k.half[0] * 0.8, 0.002, k.half[2] * 0.8] as Vec3,
          })),
        box('keyboard', [1.55, DESK_TOP + 0.017, 0.66], [0.16, 0.001, 0.05], '#b7bcc4', {
          role: 'keyboard',
        }),
      ];
    case 'dual':
      return [
        onDesk('monitor-foot', 1.45, 0.3, [0.09, 0.006, 0.07], GRAPHITE),
        onDesk('monitor-arm', 1.45, 0.27, [0.02, 0.13, 0.015], GRAPHITE),
        box('monitor', [1.45, DESK_TOP + 0.33, 0.29], [0.27, 0.17, 0.018], '#1c1d21'),
        box('screen', [1.45, DESK_TOP + 0.33, 0.3095], [0.258, 0.158, 0.0015], '#141820', {
          role: 'screen',
          emissive: 1,
        }),
        onDesk('monitor-2-foot', 2.12, 0.32, [0.08, 0.006, 0.06], GRAPHITE),
        onDesk('monitor-2-arm', 2.12, 0.29, [0.02, 0.12, 0.015], GRAPHITE),
        box('monitor-2', [2.12, DESK_TOP + 0.3, 0.31], [0.2, 0.13, 0.018], '#1c1d21'),
        box('screen-2', [2.12, DESK_TOP + 0.3, 0.3295], [0.19, 0.12, 0.0015], '#141820', {
          role: 'screen-side',
          emissive: 1,
        }),
        ...keyboard(1.55, 0.72, '#2f3034', '#45464c'),
      ];
    case 'superwide':
      // The 49-inch, 32:9 screen on the desk since 2023.
      return [
        onDesk('monitor-foot', 1.85, 0.28, [0.14, 0.006, 0.09], GRAPHITE),
        onDesk('monitor-arm', 1.85, 0.26, [0.025, 0.15, 0.015], GRAPHITE),
        box('monitor', [1.85, DESK_TOP + 0.35, 0.28], [0.612, 0.181, 0.016], '#1d1e22', {
          curve: 1.8,
        }),
        box('screen', [1.85, DESK_TOP + 0.35, 0.2975], [0.595, 0.1675, 0.0015], '#101216', {
          role: 'screen',
          emissive: 1,
          curve: 1.8,
        }),
        ...keyboard(1.8, 0.72, '#2f3034', '#45464c'),
      ];
  }
}

function props(list: readonly string[], studio: boolean): Part[] {
  const parts: Part[] = [];
  for (const prop of list) {
    if (prop === 'cd-box') parts.push(onDesk('cd-box', 2.2, 0.32, [0.07, 0.012, 0.07], '#3d5a80'));
    if (prop === 'mug')
      parts.push(
        onDesk('mug', studio ? 1.3 : 1.05, studio ? 0.8 : 0.7, [0.04, 0.05, 0.04], '#7fb79a'),
      );
    if (prop === 'coffee')
      parts.push(onDesk('coffee', 1.05, 0.7, [0.035, 0.055, 0.035], '#e8e1d4'));
    if (prop === 'ticket-bonn')
      parts.push(
        // On the studio desk the synth sits where the ticket used to: the ticket moves to the front.
        studio
          ? onDesk('ticket-bonn', 1.48, 0.82, [0.08, 0.0015, 0.035], '#f2efe6')
          : onDesk('ticket-bonn', 2.25, 0.68, [0.08, 0.0015, 0.035], '#f2efe6'),
      );
    if (prop === 'headphones')
      parts.push(
        // On the studio desk they rest on top of the right monitor speaker.
        studio
          ? box('headphones', [2.63, DESK_TOP + 0.29, 0.32], [0.08, 0.03, 0.07], '#2a2930')
          : onDesk('headphones', 1.06, 0.36, [0.08, 0.03, 0.07], '#2a2930'),
      );
    if ((prop === 'plant' || prop === 'plant-grown') && studio) {
      // The studio desk is full: the plant has grown into a floor plant, left of the desk.
      parts.push(box('plant-pot', [0.45, 0.16, 0.4], [0.12, 0.16, 0.12], '#a5654a'));
      parts.push(box('plant', [0.45, 0.62, 0.4], [0.2, 0.3, 0.2], '#4f8a5b'));
    } else if (prop === 'plant' || prop === 'plant-grown') {
      const grown = prop === 'plant-grown';
      parts.push(onDesk('plant-pot', 2.5, 0.25, [0.06, 0.06, 0.06], '#a5654a'));
      parts.push(
        box(
          'plant',
          [2.5, DESK_TOP + 0.12 + (grown ? 0.16 : 0.08), 0.25],
          [grown ? 0.1 : 0.06, grown ? 0.16 : 0.08, grown ? 0.1 : 0.06],
          '#4f8a5b',
        ),
      );
    }
  }
  return parts;
}

/** Small PC speakers, either side of the keyboard: beige next to the CRT, black after. */
function speakers(beige: boolean): Part[] {
  const body = beige ? '#d8d0bd' : '#2c2b30';
  return (
    [
      ['left', 1.05, 0.55],
      ['right', 2.45, 0.45],
    ] as const
  ).flatMap(([side, x, z]) => [
    onDesk(`speaker-${side}`, x, z, [0.045, 0.08, 0.055], body),
    box(`speaker-${side}-cone`, [x, DESK_TOP + 0.09, z + 0.057], [0.028, 0.028, 0.002], '#3a3940'),
  ]);
}

/** The studio monitors on the desk since 2023: black cabinets with a yellow ribbon tweeter. */
function studioMonitors(): Part[] {
  return (
    [
      ['left', 1.08, 0.32],
      ['right', 2.63, 0.32],
    ] as const
  ).flatMap(([side, x, z]) => [
    onDesk(`studio-${side}`, x, z, [0.075, 0.13, 0.09], '#1a1a1d'),
    box(`studio-${side}-tweeter`, [x, DESK_TOP + 0.2, z + 0.092], [0.03, 0.022, 0.002], '#e3b23c'),
    box(`studio-${side}-woofer`, [x, DESK_TOP + 0.09, z + 0.092], [0.05, 0.05, 0.002], '#2c2c30'),
  ]);
}

/** The condenser microphone on its desk stand, since 2017. */
function microphone(x: number, z: number): Part[] {
  return [
    onDesk('mic-base', x, z, [0.05, 0.006, 0.05], '#2a2930'),
    box('mic-stand', [x, DESK_TOP + 0.132, z], [0.008, 0.12, 0.008], '#2a2930'),
    box('mic', [x, DESK_TOP + 0.31, z], [0.028, 0.065, 0.028], '#b9b6ae'),
  ];
}

/** The gaming PC since 2023, on the floor by the desk's right column: a dark tower with a lit glass side. */
function gamingPc(): Part[] {
  const x = 2.76;
  const z = 0.5;
  const half: Vec3 = [0.11, 0.24, 0.23];
  return [
    box('pc-tower', [x, half[1], z], half, '#141418'),
    // The glass faces the room, so the lights inside are what the camera sees.
    box('pc-glass', [x, half[1] + 0.01, z + half[2] + 0.0015], [0.09, 0.2, 0.0015], '#07070b', {
      role: 'rgb',
      emissive: 1,
    }),
  ];
}

function lamp(x: number, z: number): Part[] {
  return [
    onDesk('lamp-foot', x, z, [0.06, 0.008, 0.06], '#2f2e35'),
    onDesk('lamp-stem', x, z, [0.01, 0.22, 0.01], '#2f2e35'),
    box('lamp', [x, DESK_TOP + 0.46, z], [0.09, 0.05, 0.09], '#e8a33d', {
      role: 'lamp',
      emissive: 1,
    }),
  ];
}

/** Every box in the room for one era. The same era always gives the same room. */
export function roomParts(era: EraId): Part[] {
  const spec = eraSpec(era);
  // The 49-inch screen came with the studio: the standing desk and the monitor speakers.
  const studio = spec.desk === 'superwide';
  return [
    ...room(),
    ...desk(studio),
    ...books(spec.books),
    ...computer(spec.desk),
    // On the studio desk the synth moves forward, next to the keyboard, to make room.
    ...(spec.synth ? (studio ? synth(2.38, 0.66) : synth(2.2, 0.48)) : []),
    ...(studio ? studioMonitors() : speakers(spec.desk === 'crt')),
    // Nothing stands between the camera and a screen: the mic and lamp keep to the sides.
    ...(Number(era) >= 2017 ? (studio ? microphone(1.0, 0.68) : microphone(1.2, 0.8)) : []),
    ...props(spec.props, studio),
    ...(spec.daylight < 1 ? (studio ? lamp(2.76, 0.6) : lamp(2.58, 0.55)) : []),
    ...(studio ? gamingPc() : []),
  ];
}

/** The canvas a screen is painted on: 640 pixels tall and as wide as the screen's own shape. */
export function screenCanvasSize(screen: Part): { width: number; height: number } {
  const height = 640;
  return { width: Math.round((height * screen.half[0]) / screen.half[1]), height };
}

/** The room's shell (floor, walls, rug, window frame) takes shadows; everything else casts them. */
export function castsShadow(part: Part): boolean {
  return !/^(floor|wall-|rug|window-frame)/.test(part.id);
}
