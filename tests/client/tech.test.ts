// @vitest-environment jsdom
import { beforeEach, describe, expect, test } from 'vitest';
import { initTech } from '../../src/client/tech.ts';

const PAGE = `<section id="tools"><div class="tech-group">
<ul class="tiles">
<li><button class="tile" type="button" aria-expanded="false" aria-controls="tech-rust">Rust</button></li>
<li><button class="tile" type="button" aria-expanded="false" aria-controls="tech-php">PHP</button></li>
</ul>
<div class="tech-notes"><div class="tech-note" id="tech-rust"><p>Since 2017.</p></div><div class="tech-note" id="tech-php"><p>From 2010.</p></div></div>
</div></section>`;

describe('what I work with', () => {
  beforeEach(() => {
    document.body.innerHTML = PAGE;
    initTech(document);
  });
  const tile = (id: string) =>
    document.querySelector<HTMLButtonElement>(`[aria-controls="${id}"]`)!;
  const note = (id: string) => document.getElementById(id)!;

  test('notes start closed once the script runs', () => {
    expect(note('tech-rust').hidden).toBe(true);
    expect(note('tech-php').hidden).toBe(true);
  });

  test('a click opens a note, a second click closes it', () => {
    tile('tech-rust').click();
    expect(note('tech-rust').hidden).toBe(false);
    expect(tile('tech-rust').getAttribute('aria-expanded')).toBe('true');
    tile('tech-rust').click();
    expect(note('tech-rust').hidden).toBe(true);
    expect(tile('tech-rust').getAttribute('aria-expanded')).toBe('false');
  });

  test('one note at a time in a group', () => {
    tile('tech-rust').click();
    tile('tech-php').click();
    expect(note('tech-rust').hidden).toBe(true);
    expect(tile('tech-rust').getAttribute('aria-expanded')).toBe('false');
    expect(note('tech-php').hidden).toBe(false);
  });

  test('Escape closes the open note and gives focus back to its tile', () => {
    tile('tech-php').click();
    note('tech-php').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(note('tech-php').hidden).toBe(true);
    expect(document.activeElement).toBe(tile('tech-php'));
  });
});
