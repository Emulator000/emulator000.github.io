import { describe, expect, test } from 'vitest';
import { STACK, STACK_FROM, STACK_TO } from '../../src/content/stack.ts';

describe('the technology timeline', () => {
  test('every span sits inside the story and runs forwards', () => {
    for (const strand of STACK)
      for (const [from, to] of strand.spans) {
        expect(from).toBeGreaterThanOrEqual(STACK_FROM);
        expect(to ?? STACK_TO).toBeLessThanOrEqual(STACK_TO);
        expect(to ?? STACK_TO).toBeGreaterThanOrEqual(from);
      }
  });

  test('Rust runs from 2017 to today, and AI is part of today', () => {
    const rust = STACK.find((s) => s.name === 'Rust');
    expect(rust?.spans).toEqual([[2017, null]]);
    const ai = STACK.find((s) => typeof s.name !== 'string' && /AI/.test(s.name.en));
    expect(ai?.spans).toEqual([[2022, null]]);
  });
});

describe('the technology marks', () => {
  test('the sprite has a mark for every technology that has a logo, and nothing else', async () => {
    const { readFileSync } = await import('node:fs');
    const { TECH } = await import('../../src/content/tech.ts');
    const sprite = readFileSync('public/images/tech.svg', 'utf8');
    const ids = [...sprite.matchAll(/<symbol id="([a-z-]+)"/g)].map((m) => m[1]).sort();
    const wanted = TECH.flatMap((g) => g.items.filter((t) => t.logo).map((t) => t.slug)).sort();
    expect(ids).toEqual(wanted);
  });
});
