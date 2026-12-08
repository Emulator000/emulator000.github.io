// @vitest-environment jsdom
import { beforeEach, describe, expect, test } from 'vitest';
import { initHints, learn } from '../../src/room/hints.ts';

const STAGE = `<div class="stage"><ul class="hints">
<li data-hint="look">Drag</li><li data-hint="type">Type</li><li data-hint="play">Play</li>
</ul></div>`;

describe('the room’s hints', () => {
  beforeEach(() => {
    localStorage.clear();
    document.body.innerHTML = STAGE;
  });
  const stage = () => document.querySelector<HTMLElement>('.stage')!;
  const hint = (name: string) => document.querySelector<HTMLElement>(`[data-hint="${name}"]`)!;

  test('a hint goes once the visitor has done what it says', () => {
    initHints(stage());
    learn(stage(), 'play');
    expect(hint('play').hidden).toBe(true);
    expect(hint('look').hidden).toBe(false);
  });

  test('and stays gone on the next visit', () => {
    learn(stage(), 'look');
    document.body.innerHTML = STAGE;
    initHints(stage());
    expect(hint('look').hidden).toBe(true);
    expect(hint('type').hidden).toBe(false);
  });
});
