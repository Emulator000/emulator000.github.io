import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { unscramble } from '../../src/client/music.ts';
import { DRAWN } from '../../src/content/drawn.ts';

describe('drawn names', () => {
  test('are outlines only: path commands and numbers, never letters of text', () => {
    for (const [key, shape] of Object.entries(DRAWN)) expect(shape.d, key).toMatch(/^[MLHVQCZ0-9 .-]+$/);
  });

  test('the avatar file is not an image until the page unscrambles it', () => {
    const bytes = new Uint8Array(readFileSync('public/media/m1.bin'));
    expect(String.fromCharCode(...bytes.slice(0, 4))).not.toBe('RIFF');
    const image = unscramble(bytes);
    expect(String.fromCharCode(...image.slice(0, 4))).toBe('RIFF');
    expect(String.fromCharCode(...image.slice(8, 12))).toBe('WEBP');
  });

  test('the set loop is not a video until the page unscrambles it', () => {
    const bytes = new Uint8Array(readFileSync('public/media/m2.bin'));
    expect(String.fromCharCode(...bytes.slice(4, 8))).not.toBe('ftyp');
    expect(String.fromCharCode(...unscramble(bytes).slice(4, 8))).toBe('ftyp');
  });
});
