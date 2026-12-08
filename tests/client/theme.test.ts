// @vitest-environment jsdom
import { beforeEach, describe, expect, test } from 'vitest';
import { applyTheme, resolveTheme } from '../../src/client/theme.ts';

describe('theme', () => {
  beforeEach(() => localStorage.clear());

  test('the site starts in day mode whatever the system says; only a stored choice changes it', () => {
    expect(resolveTheme(null, true)).toBe('light');
    expect(resolveTheme(null, false)).toBe('light');
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
  });

  test('applying a theme sets the attribute, names the other mode on the button and remembers it', () => {
    const button = document.createElement('button');
    button.innerHTML = '<svg class="icon"></svg>';
    button.dataset.dark = 'Switch to dark';
    button.dataset.light = 'Switch to light';
    applyTheme('dark', document.documentElement, button);
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(button.dataset.state).toBe('dark');
    expect(button.getAttribute('aria-label')).toBe('Switch to light');
    expect(button.querySelector('svg')).not.toBeNull();
    expect(localStorage.getItem('theme')).toBe('dark');
  });
});
