import type { EraId } from '../content/types.ts';
import type { Shell } from './shell.ts';

const LOOK: Record<EraId, { bg: string; ink: string; prompt: string }> = {
  '2005': { bg: '#000000', ink: '#c0c0c0', prompt: '#c0c0c0' },
  '2007': { bg: '#000000', ink: '#c0c0c0', prompt: '#c0c0c0' },
  '2010': { bg: '#16181d', ink: '#d7dae0', prompt: '#98c379' },
  '2015': { bg: '#1f2430', ink: '#e6e1cf', prompt: '#e9a7c0' },
  '2017': { bg: '#141820', ink: '#e6e6e6', prompt: '#f0b055' },
  '2023': { bg: '#141820', ink: '#e6e6e6', prompt: '#8cc6a7' },
  '2025': { bg: '#121016', ink: '#ece6e8', prompt: '#ff7a66' },
  '2026': { bg: '#fbfaf7', ink: '#22252a', prompt: '#2e6a4f' },
};

/** The shell as it looks on that era's screen: a DOS prompt on the CRT, a terminal later on. */
export function drawShell(
  ctx: CanvasRenderingContext2D,
  shell: Shell,
  era: EraId,
  cursorOn: boolean,
): void {
  const { width: w, height: h } = ctx.canvas;
  const look = LOOK[era];
  const size = Math.round(h / (era === '2026' ? 22 : 18));
  const line = Math.round(size * 1.35);
  const pad = Math.round(size * 1.1);
  ctx.fillStyle = look.bg;
  ctx.fillRect(0, 0, w, h);
  ctx.font = `${size}px "Atkinson Hyperlegible Mono", ui-monospace, monospace`;
  ctx.textBaseline = 'top';
  const rows = Math.floor((h - pad * 2) / line) - 1;
  const visible = shell.lines.slice(-rows);
  visible.forEach((text, i) => {
    const isPrompt = text.startsWith(shell.prompt);
    ctx.fillStyle = isPrompt ? look.prompt : look.ink;
    ctx.fillText(text, pad, pad + i * line, w - pad * 2);
  });
  const y = pad + visible.length * line;
  ctx.fillStyle = look.prompt;
  ctx.fillText(`${shell.prompt} `, pad, y);
  const promptWidth = ctx.measureText(`${shell.prompt} `).width;
  ctx.fillStyle = look.ink;
  ctx.fillText(shell.input, pad + promptWidth, y);
  if (cursorOn) {
    const x = pad + promptWidth + ctx.measureText(shell.input).width;
    ctx.fillRect(
      x + 2,
      era === '2005' ? y + size * 0.8 : y,
      era === '2005' ? size * 0.6 : size * 0.12,
      era === '2005' ? size * 0.18 : size,
    );
  }
}
