import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';

const css = readFileSync(join(import.meta.dirname, '../../src/styles/tokens.css'), 'utf8');
const token = (name: string) => {
  const match = new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`, 'i').exec(css);
  if (!match?.[1]) throw new Error(`no token ${name}`);
  return match[1];
};
const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
};

describe('text contrast is at least 4.5:1', () => {
  for (const theme of ['day', 'night']) {
    for (const text of ['ink', 'muted', 'faint', 'moss']) {
      test(`${theme} ${text}`, () => {
        expect(contrast(token(`${theme}-${text}`), token(`${theme}-bg`))).toBeGreaterThanOrEqual(
          4.5,
        );
      });
    }
  }

  test('every era of the story', () => {
    const eras = [
      ...css.matchAll(
        /\[data-era='(\d{4})'\] \{\s*--story-bg: (#[0-9a-f]{6});\s*--story-ink: (#[0-9a-f]{6});\s*--story-muted: (#[0-9a-f]{6});\s*--story-accent: (#[0-9a-f]{6});/gi,
      ),
    ];
    expect(eras.length).toBeGreaterThanOrEqual(6);
    for (const [, era, bg, ink, muted, accent] of eras) {
      for (const [name, color] of [
        ['ink', ink],
        ['muted', muted],
        ['accent', accent],
      ] as const) {
        expect(contrast(color!, bg!), `${era} ${name}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});
