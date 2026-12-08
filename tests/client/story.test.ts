// @vitest-environment jsdom
import { describe, expect, test } from 'vitest';
import { initStory } from '../../src/client/story.ts';

describe('the story as it scrolls', () => {
  test('within a chapter, scrolling on writes nothing to the menu: each write restyles it', async () => {
    document.body.innerHTML =
      '<header class="nav"></header><div class="story"><section class="chapter" data-era="2026"></section></div>';
    const story = document.querySelector<HTMLElement>('.story')!;
    // The story runs down past the menu, so the menu wears its colours.
    story.getBoundingClientRect = () => ({ top: -400, bottom: 3000, height: 3400 }) as DOMRect;
    const nav = document.querySelector<HTMLElement>('header.nav')!;
    initStory(document);
    expect(nav.dataset.era).toBe('2026');
    let rewrites = 0;
    const mutations = new MutationObserver((records) => (rewrites += records.length));
    mutations.observe(nav, { attributes: true });
    let updates = 0;
    addEventListener('story:progress', () => (updates += 1));
    for (let i = 0; i < 4; i++) window.dispatchEvent(new Event('resize'));
    await new Promise((frame) => requestAnimationFrame(() => requestAnimationFrame(frame)));
    expect(updates).toBeGreaterThan(0);
    expect(rewrites + mutations.takeRecords().length).toBe(0);
  });
});
