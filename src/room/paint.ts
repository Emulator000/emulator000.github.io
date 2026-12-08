import type { EraId } from '../content/types.ts';
import type { City, Sky } from './eras.ts';

/** What the sky looks like through the window, top to bottom. */
const SKIES: Record<Sky, [string, string]> = {
  night: ['#0f1530', '#2a2748'],
  dusk: ['#2b2a52', '#b8737a'],
  rain: ['#3c4656', '#59606c'],
  evening: ['#1d2547', '#6b5a7a'],
  day: ['#a9c8e6', '#f3dcc0'],
};

/** Building heights, as fractions of the window, left to right. */
const SKYLINES: Record<City, number[]> = {
  modena: [0.22, 0.3, 0.25, 0.62, 0.27, 0.21, 0.31],
  dublin: [0.19, 0.27, 0.22, 0.25, 0.2, 0.28, 0.21, 0.18],
  milan: [0.34, 0.52, 0.4, 0.78, 0.47, 0.61, 0.37],
};

/** Paints the city behind the window: sky, skyline, lit windows, and rain in Dublin. */
/** A repeatable random number in [0, 1) for a seed: the same seed, the same number. */
const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Where rain drop `i` is at time `t`: falling, slanting a little, wrapping back to the top. */
export function rainDrop(i: number, w: number, h: number, t: number): { x: number; y: number } {
  const speed = 420 + hash(i) * 180;
  const y = ((hash(i + 0.5) * (h + 20) + t * speed) % (h + 20)) - 10;
  const x = (((hash(i + 0.25) * w - y * 0.25) % w) + w) % w;
  return { x, y };
}

/** Whether a building's window is lit at time `t`: each one switches on its own slow clock. */
export function litWindow(building: number, row: number, col: number, t: number): boolean {
  const seed = building * 131 + row * 17 + col * 7;
  const period = 25 + hash(seed) * 70;
  const phase = hash(seed + 3) * period;
  return hash(seed + 11 + Math.floor((t + phase) / period) * 0.37) < 0.32;
}

/** How bright star `i` is at time `t`. */
export function starAlpha(i: number, t: number): number {
  return 0.45 + 0.35 * Math.sin(t * (0.8 + hash(i) * 1.6) + hash(i + 7) * Math.PI * 2);
}

/** Where cloud `i` is at time `t`: drifting slowly to the right, wrapping round. */
export function cloudX(i: number, w: number, t: number): number {
  return ((hash(i) * (w + 160) + t * (6 + hash(i + 3) * 6)) % (w + 160)) - 80;
}

/** The plane that crosses the night sky now and then: where it is, or null between crossings. */
export function planeAt(w: number, t: number): { x: number; on: boolean } | null {
  const cycle = t % 30;
  if (cycle > 14) return null;
  return { x: (cycle / 14) * (w + 40) - 20, on: Math.floor(t * 1.25) % 2 === 0 };
}

export function paintWindow(ctx: CanvasRenderingContext2D, city: City, sky: Sky, t = 0): void {
  const { width: w, height: h } = ctx.canvas;
  const day = sky === 'day';
  const gradient = ctx.createLinearGradient(0, 0, 0, h);
  gradient.addColorStop(0, SKIES[sky][0]);
  gradient.addColorStop(1, SKIES[sky][1]);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);
  if (sky === 'night' || sky === 'evening') {
    for (let i = 0; i < 18; i += 1) {
      ctx.fillStyle = `rgba(255,255,255,${starAlpha(i, t).toFixed(2)})`;
      ctx.fillRect(((i * 97) % w) | 0, ((i * 53) % (h * 0.45)) | 0, 2, 2);
    }
    const plane = planeAt(w, t);
    if (plane?.on) {
      ctx.fillStyle = '#ff6a5c';
      ctx.fillRect(plane.x | 0, (h * 0.14) | 0, 3, 3);
    }
  }
  if (sky === 'day' || sky === 'dusk' || sky === 'evening') {
    ctx.fillStyle = day ? 'rgba(255,255,255,0.75)' : 'rgba(255,220,200,0.28)';
    for (let i = 0; i < 3; i += 1) {
      const x = cloudX(i, w, t);
      const y = h * (0.08 + i * 0.09);
      ctx.beginPath();
      ctx.roundRect(x, y, 90 + i * 20, 16, 8);
      ctx.roundRect(x + 22, y - 9, 44, 18, 9);
      ctx.fill();
    }
  }
  const heights = SKYLINES[city];
  const slot = w / heights.length;
  heights.forEach((share, i) => {
    const bw = slot * 0.82;
    const bh = h * share;
    const x = i * slot + slot * 0.09;
    ctx.fillStyle = day ? '#b9c3cf' : '#141a2e';
    ctx.fillRect(x, h - bh, bw, bh);
    if (city === 'modena' && i === 3) {
      // The Ghirlandina: a bell tower with a spire.
      ctx.beginPath();
      ctx.moveTo(x, h - bh);
      ctx.lineTo(x + bw / 2, h - bh - bh * 0.35);
      ctx.lineTo(x + bw, h - bh);
      ctx.fill();
    }
    if (city === 'milan' && i === 3) ctx.fillRect(x + bw / 2 - 1, h - bh - h * 0.12, 3, h * 0.12);
    if (!day) {
      ctx.fillStyle = '#f6c46a';
      for (let row = 0; row * 14 + 10 < bh; row += 1)
        for (let col = 0; col * 12 + 8 < bw; col += 1)
          if (litWindow(i, row, col, t))
            ctx.fillRect(x + 5 + col * 12, h - bh + 8 + row * 14, 4, 5);
    }
  });
  if (sky === 'rain') {
    ctx.strokeStyle = 'rgba(214,224,236,0.45)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 90; i += 1) {
      const { x, y } = rainDrop(i, w, h, t);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 4, y + 16);
      ctx.stroke();
    }
  }
}

/** Code-like lines for a screen that is showing an editor. */
/** How far a code screen has scrolled at time `t`: whole lines gone by, and the part of the next. */
export function codeScroll(t: number): { first: number; offset: number } {
  const lines = Math.max(0, t) * 0.7;
  const first = Math.floor(lines);
  return { first, offset: lines - first };
}

/** Whether the cursor shows at time `t`: on and off twice a second. */
export function cursorOn(t: number): boolean {
  return Math.floor(t * 2) % 2 === 0;
}

/** Where the DAW's playhead is at time `t`, between the track headers and the right edge. */
export function playheadX(w: number, head: number, t: number): number {
  return head + ((Math.max(0, t) * 60) % (w - head));
}

/** Code-like lines for a screen showing an editor, scrolling slowly, with a blinking cursor. */
export function paintCode(
  ctx: CanvasRenderingContext2D,
  palette: { bg: string; ink: string[] },
  seed: number,
  t = 0,
): void {
  const { width: w, height: h } = ctx.canvas;
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, w, h);
  const line = Math.max(10, Math.round(h / 22));
  const { first, offset } = codeScroll(t);
  const rows = Math.floor((h - 2 * line) / line);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, line * 0.6, w, h - line * 1.2);
  ctx.clip();
  let last = { x: line, y: line };
  for (let i = 0; i <= rows; i += 1) {
    // Each line keeps its own shape as it scrolls: it is the same file going by.
    const row = first + i;
    const indent = ((row * 5 + seed) % 4) * line;
    const length = Math.min(
      (0.25 + ((row * 37 + seed * 11) % 50) / 100) * w,
      w - 2 * line - indent,
    );
    const y = line + (i - offset) * line;
    ctx.fillStyle = palette.ink[(row + seed) % palette.ink.length]!;
    ctx.fillRect(line + indent, y, length, line * 0.42);
    if (y < h - line * 2) last = { x: line + indent + length, y };
  }
  ctx.restore();
  if (cursorOn(t)) {
    ctx.fillStyle = palette.ink[0]!;
    ctx.fillRect(last.x + line * 0.3, last.y - line * 0.12, line * 0.4, line * 0.66);
  }
}

export const SCREEN_LOOK: Record<EraId, { bg: string; ink: string[] }> = {
  '2005': { bg: '#0b1f1d', ink: ['#7fe0cc', '#5fb8a6', '#a6f0de'] },
  '2007': { bg: '#2b2f33', ink: ['#f29b38', '#9bd26b', '#6fb1f2', '#e8e070'] },
  '2010': { bg: '#16181d', ink: ['#c9d1d9', '#e5c07b', '#61afef'] },
  '2015': { bg: '#1f2430', ink: ['#e9a7c0', '#c9d1d9', '#8ab4f8'] },
  '2017': { bg: '#141820', ink: ['#f0b055', '#c9d1d9', '#8cc6a7'] },
  '2023': { bg: '#141820', ink: ['#8cc6a7', '#c9d1d9', '#8ab4f8'] },
  '2025': { bg: '#121016', ink: ['#ff7a66', '#f0b055', '#8ab4f8', '#8cc6a7'] },
  '2026': { bg: '#fbfaf7', ink: ['#22252a', '#585d65', '#2e6a4f'] },
};

/** A DAW's arrangement for the music desks, drawn from a fixed seed so it is the same every time. */
export function paintDaw(
  ctx: CanvasRenderingContext2D,
  era: '2007' | '2025' = '2025',
  t = 0,
): void {
  const { width: w, height: h } = ctx.canvas;
  const look = SCREEN_LOOK[era];
  let seed = Number(era);
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  ctx.fillStyle = look.bg;
  ctx.fillRect(0, 0, w, h);
  // Transport bar.
  const bar = h * 0.08;
  ctx.fillStyle = era === '2007' ? '#3a4046' : '#1d1822';
  ctx.fillRect(0, 0, w, bar);
  ctx.fillStyle = look.ink[0]!;
  ctx.fillRect(w * 0.42, bar * 0.3, bar * 0.4, bar * 0.4);
  ctx.fillStyle = '#4a4250';
  for (let i = 0; i < 6; i += 1)
    ctx.fillRect(w * 0.02 + i * bar * 0.9, bar * 0.32, bar * 0.6, bar * 0.36);
  // Tracks: a header column, then clips.
  const rows = 8;
  const top = bar + h * 0.02;
  const rowH = (h - top - h * 0.03) / rows;
  const head = w * 0.13;
  for (let r = 0; r < rows; r += 1) {
    const y = top + r * rowH;
    ctx.fillStyle =
      era === '2007' ? (r % 2 ? '#30353a' : '#33383e') : r % 2 ? '#17131b' : '#1a161f';
    ctx.fillRect(0, y, w, rowH);
    ctx.fillStyle = '#2a2430';
    ctx.fillRect(w * 0.01, y + rowH * 0.15, head - w * 0.02, rowH * 0.7);
    const color = look.ink[r % look.ink.length]!;
    let x = head + w * 0.01 + rand() * w * 0.05;
    while (x < w * 0.97) {
      const len = Math.min(w * (0.06 + rand() * 0.16), w * 0.97 - x);
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = color;
      ctx.fillRect(x, y + rowH * 0.12, len, rowH * 0.76);
      // A waveform inside each clip.
      ctx.globalAlpha = 0.45;
      ctx.fillStyle = look.bg;
      for (let px = x + 3; px < x + len - 3; px += 5) {
        const amp = (0.15 + rand() * 0.6) * rowH * 0.3;
        ctx.fillRect(px, y + rowH / 2 - amp, 2, amp * 2);
      }
      ctx.globalAlpha = 1;
      x += len + w * (0.01 + rand() * 0.05);
    }
  }
  // The playhead, running across the arrangement.
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(playheadX(w, head, t), bar, 2, h - bar);
}

/** Seconds for the gaming PC's lights to go once round the colours. */
export const NEON_PERIOD = 9;

/** The gaming PC's colour at time `t`: a fully saturated hue, going round every NEON_PERIOD seconds. */
export function neonColor(t: number, offset = 0): [number, number, number] {
  const h = ((((t / NEON_PERIOD + offset) % 1) + 1) % 1) * 6;
  const x = 1 - Math.abs((h % 2) - 1);
  const [r, g, b] =
    h < 1
      ? [1, x, 0]
      : h < 2
        ? [x, 1, 0]
        : h < 3
          ? [0, 1, x]
          : h < 4
            ? [0, x, 1]
            : h < 5
              ? [x, 0, 1]
              : [1, 0, x];
  return [r, g, b];
}

const css = ([r, g, b]: [number, number, number], a = 1) =>
  `rgba(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)},${a})`;

/** The gaming PC through its glass: three RGB fans, each a step further round the colours. */
/**
 * Where the three fans sit on the PC's glass: one to each third, a ring as wide as a 120 mm fan
 * in its slot, with room between one ring and the next.
 */
export function fanLayout(
  w: number,
  h: number,
): { x: number; y: number; r: number; line: number }[] {
  const cell = h / 3;
  const r = Math.min(w * 0.3, cell * 0.4);
  const line = r * 0.18;
  return [0, 1, 2].map((i) => ({ x: w / 2, y: cell * (i + 0.5), r, line }));
}

export function paintRgb(ctx: CanvasRenderingContext2D, t: number): void {
  const { width: w, height: h } = ctx.canvas;
  ctx.fillStyle = '#07070b';
  ctx.fillRect(0, 0, w, h);
  const fans = fanLayout(w, h);
  const cell = h / 3;
  // The glows first, each kept to its own third, then the rings and hubs over them: no glow
  // ever paints over a neighbour's ring.
  fans.forEach(({ x, y, r }, i) => {
    const color = neonColor(t, i * 0.12);
    const glow = ctx.createRadialGradient(x, y, r * 0.3, x, y, r * 1.3);
    glow.addColorStop(0, css(color, 0.35));
    glow.addColorStop(1, css(color, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(0, cell * i, w, cell);
  });
  fans.forEach(({ x, y, r, line }, i) => {
    ctx.lineWidth = line;
    ctx.strokeStyle = css(neonColor(t, i * 0.12));
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#111116';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
  });
}

/** The 404 screen's lines, as rustc would put it. A long address is cut short. */
export function lostLines(path: string): string[] {
  const shown = path.length > 53 ? `${path.slice(0, 52)}…` : path;
  return [
    'error[E0404]: page not found',
    `  --> ${shown}`,
    '   |',
    '   = note: nothing lives at this address on the new site',
    '   = help: try the home page, or the writing',
  ];
}

/** The 404 page's screen: the error in compiler colours, and a prompt with a blinking cursor. */
export function paintLost(ctx: CanvasRenderingContext2D, path: string, t = 0): void {
  const { width: w, height: h } = ctx.canvas;
  ctx.fillStyle = '#14161b';
  ctx.fillRect(0, 0, w, h);
  const size = Math.round(h / 13);
  const line = size * 1.5;
  const x0 = Math.round(w * 0.08);
  let y = Math.round(h * 0.2);
  ctx.textBaseline = 'top';
  const font = (bold: boolean) =>
    `${bold ? '700' : '400'} ${size}px ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace`;
  const draw = (parts: [string, string, boolean][]) => {
    let x = x0;
    for (const [text, colour, bold] of parts) {
      ctx.font = font(bold);
      ctx.fillStyle = colour;
      ctx.fillText(text, x, y);
      x += ctx.measureText(text).width;
    }
    y += line;
    return x;
  };
  const [title, arrow, gutter, note, help] = lostLines(path);
  const blue = '#6cb6ff';
  const ink = '#e8e6e1';
  draw([
    ['error[E0404]', '#ff6b5e', true],
    [title!.slice('error[E0404]'.length), ink, true],
  ]);
  draw([
    ['  --> ', blue, true],
    [arrow!.slice(6), ink, false],
  ]);
  draw([[gutter!, blue, true]]);
  draw([
    ['   = ', blue, true],
    ['note', ink, true],
    [note!.slice('   = note'.length), ink, false],
  ]);
  draw([
    ['   = ', blue, true],
    ['help', '#8cc6a7', true],
    [help!.slice('   = help'.length), ink, false],
  ]);
  y += line * 0.6;
  const end = draw([['$ ', '#8cc6a7', true]]);
  if (cursorOn(t)) {
    ctx.fillStyle = ink;
    ctx.fillRect(end, y - line + size * 0.05, size * 0.55, size);
  }
}
