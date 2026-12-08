// @vitest-environment jsdom
import { beforeEach, describe, expect, test } from 'vitest';
import { initSound } from '../../src/client/music.ts';

describe('the set’s sound switch', () => {
  beforeEach(() => {
    document.body.innerHTML = `<div class="intro-art">
<video class="loop" muted></video>
<button class="sound" type="button" hidden aria-pressed="false" aria-label="Turn the sound on" data-on="Turn the sound on" data-off="Turn the sound off"></button>
</div>`;
  });
  const video = () => document.querySelector('video')!;
  const button = () => document.querySelector<HTMLButtonElement>('button.sound')!;

  test('stays hidden until the loop is actually playing', () => {
    initSound(video());
    expect(button().hidden).toBe(true);
    video().dispatchEvent(new Event('playing'));
    expect(button().hidden).toBe(false);
  });

  test('the sound is off until the visitor turns it on, and off again with a second press', () => {
    initSound(video());
    video().dispatchEvent(new Event('playing'));
    expect(video().muted).toBe(true);
    button().click();
    expect(video().muted).toBe(false);
    expect(button().getAttribute('aria-pressed')).toBe('true');
    expect(button().getAttribute('aria-label')).toBe('Turn the sound off');
    button().click();
    expect(video().muted).toBe(true);
    expect(button().getAttribute('aria-pressed')).toBe('false');
    expect(button().getAttribute('aria-label')).toBe('Turn the sound on');
  });
});
