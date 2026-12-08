import { describe, expect, test } from 'vitest';
import { ICON_NAMES, icon } from '../../src/build/icons.ts';

describe('icons', () => {
  test('the set covers what the site needs', () => {
    for (const name of [
      'sun',
      'moon',
      'globe',
      'mail',
      'github',
      'linkedin',
      'rss',
      'external',
      'arrow-down',
      'arrow-left',
      'volume',
      'volume-off',
      'piano',
      'code',
    ])
      expect(ICON_NAMES).toContain(name);
  });

  test('every icon is drawn the same way and stays decorative', () => {
    for (const name of ICON_NAMES) {
      const svg = String(icon(name));
      expect(svg, name).toMatch(/^<svg class="icon icon-[a-z-]+" viewBox="0 0 24 24"/);
      expect(svg, name).toContain('aria-hidden="true"');
      expect(svg, name).toContain('focusable="false"');
      expect(svg, name).not.toMatch(/#[0-9a-f]{3,6}/i);
    }
  });
});
