// @vitest-environment jsdom
import { describe, expect, test } from 'vitest';
import { initVersus, introPhases, versusProgress } from '../../src/client/versus.ts';

const page = (scrollY: number) => {
  document.body.innerHTML = '<div class="story"><section class="intro-dev"></section></div>';
  Object.defineProperty(document.querySelector('.intro-dev'), 'offsetHeight', { value: 1000 });
  Object.defineProperty(window, 'scrollY', { value: scrollY, configurable: true });
  return document.querySelector<HTMLElement>('.story')!;
};

describe('the first screen’s hand-off to the story', () => {
  test('progress runs from 0 at the top to 1 once the first screen has scrolled away', () => {
    expect(versusProgress(0, 900)).toBe(0);
    expect(versusProgress(450, 900)).toBeCloseTo(0.5, 5);
    expect(versusProgress(5000, 900)).toBe(1);
    expect(versusProgress(-20, 900)).toBe(0);
  });

  test('two phases: the cut straightens first, then the panel wipes off', () => {
    expect(introPhases(0)).toEqual({ straighten: 0, wipe: 0 });
    expect(introPhases(0.2)).toEqual({ straighten: 0.5, wipe: 0 });
    expect(introPhases(0.4)).toEqual({ straighten: 1, wipe: 0 });
    expect(introPhases(0.7).straighten).toBe(1);
    expect(introPhases(0.7).wipe).toBeCloseTo(0.5, 9);
    expect(introPhases(1)).toEqual({ straighten: 1, wipe: 1 });
  });

  test('scrolling sets both phases on the story, and marks it done once the panel is gone', () => {
    // 70% of the way through the hand-off, which runs over 85% of the first screen.
    const story = page(595);
    initVersus(document, { reduced: false, schedule: (run) => run() });
    expect(story.style.getPropertyValue('--a')).toBe('1.000');
    expect(story.style.getPropertyValue('--b')).toBe('0.500');
    expect(story.hasAttribute('data-intro-done')).toBe(false);
    Object.defineProperty(window, 'scrollY', { value: 1200, configurable: true });
    window.dispatchEvent(new Event('scroll'));
    expect(story.hasAttribute('data-intro-done')).toBe(true);
  });

  test('with reduced motion the panel switches at once instead of moving', () => {
    const story = page(300);
    initVersus(document, { reduced: true, schedule: (run) => run() });
    expect(story.style.getPropertyValue('--b')).toBe('0.000');
    Object.defineProperty(window, 'scrollY', { value: 600, configurable: true });
    window.dispatchEvent(new Event('scroll'));
    expect(story.style.getPropertyValue('--a')).toBe('1.000');
    expect(story.style.getPropertyValue('--b')).toBe('1.000');
  });
});

describe('the set loop', () => {
  test('plays only when motion is welcome and the connection can take it', async () => {
    const { shouldPlayLoop } = await import('../../src/client/music.ts');
    expect(shouldPlayLoop({ reduced: false, saveData: false, slow: false })).toBe(true);
    expect(shouldPlayLoop({ reduced: true, saveData: false, slow: false })).toBe(false);
    expect(shouldPlayLoop({ reduced: false, saveData: true, slow: false })).toBe(false);
    expect(shouldPlayLoop({ reduced: false, saveData: false, slow: true })).toBe(false);
  });
});

describe('landing on the introduction', () => {
  test('jumping to “In short” finishes the hand-off: no strip of panel is left at the edge', () => {
    // The browser stops 32px above the heading (scroll-padding); the first screen is 1000px tall.
    const story = page(968);
    initVersus(document, { reduced: false, schedule: (run) => run() });
    expect(story.style.getPropertyValue('--b')).toBe('1.000');
    expect(story.hasAttribute('data-intro-done')).toBe(true);
  });

  test('past the hand-off, scrolling on writes nothing: every write restyles the whole story', () => {
    const story = page(1200);
    initVersus(document, { reduced: false, schedule: (run) => run() });
    let writes = 0;
    const set = story.style.setProperty.bind(story.style);
    story.style.setProperty = (...args: Parameters<CSSStyleDeclaration['setProperty']>) => {
      writes += 1;
      set(...args);
    };
    const mutations = new MutationObserver(() => {});
    mutations.observe(story, { attributes: true });
    for (const y of [1300, 1800, 2600, 4000]) {
      Object.defineProperty(window, 'scrollY', { value: y, configurable: true });
      window.dispatchEvent(new Event('scroll'));
    }
    expect(writes).toBe(0);
    expect(mutations.takeRecords()).toEqual([]);
  });
});
