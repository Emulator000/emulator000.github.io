// @vitest-environment jsdom
import { beforeEach, describe, expect, test } from 'vitest';
import { initMenu } from '../../src/client/menu.ts';

describe('the phone menu', () => {
  beforeEach(() => {
    document.body.innerHTML = `<header class="nav"><a class="home" href="/">Name</a>
<button class="menu" type="button" aria-expanded="false" aria-controls="menu" aria-label="Menu"></button>
<ul id="menu"><li><a href="/projects/">Projects</a></li><li><a href="#contact">Contact</a></li></ul></header>
<main><p>Text</p></main>`;
    initMenu(document);
  });
  const nav = () => document.querySelector<HTMLElement>('header.nav')!;
  const button = () => document.querySelector<HTMLButtonElement>('button.menu')!;

  test('the button opens and closes the menu, and says which it is', () => {
    button().click();
    expect(nav().hasAttribute('data-open')).toBe(true);
    expect(button().getAttribute('aria-expanded')).toBe('true');
    button().click();
    expect(nav().hasAttribute('data-open')).toBe(false);
    expect(button().getAttribute('aria-expanded')).toBe('false');
  });

  test('Escape closes it and gives the focus back to the button', () => {
    button().click();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(nav().hasAttribute('data-open')).toBe(false);
    expect(document.activeElement).toBe(button());
  });

  test('choosing a link, or tapping outside, closes it', () => {
    button().click();
    document.querySelector<HTMLAnchorElement>('#menu a[href="#contact"]')!.click();
    expect(nav().hasAttribute('data-open')).toBe(false);
    button().click();
    document.querySelector('main p')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(nav().hasAttribute('data-open')).toBe(false);
  });
});
