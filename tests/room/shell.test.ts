import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { loadTerms, scanText } from '../../src/build/privacy.ts';
import { COMMANDS, type ShellData, createShell, eraForYear } from '../../src/room/shell.ts';

const DATA: ShellData = {
  lang: 'en',
  projects: [
    { slug: 'numen', name: 'Numen', url: 'https://numen.it' },
    { slug: 'driftengine', name: 'DriftEngine', url: 'https://driftengine.dev' },
    { slug: 'cardroid', name: 'Car Droid', url: 'https://cardroid.cc' },
  ],
  eras: ['2005', '2007', '2010', '2015', '2017', '2023', '2025', '2026'],
};

describe('shell', () => {
  test('story jumps to the chapter that holds the year', () => {
    expect(eraForYear(2006)).toBe('2005');
    expect(eraForYear(2007)).toBe('2007');
    expect(eraForYear(2009)).toBe('2007');
    expect(eraForYear(2016)).toBe('2015');
    expect(eraForYear(2025)).toBe('2025');
    expect(eraForYear(2024)).toBe('2023');
    expect(eraForYear(2030)).toBe('2026');
    expect(createShell(DATA, '2017').run('story 2016').effects).toEqual([
      { kind: 'scroll', to: '#y2015' },
    ]);
  });

  test('open finds a project by name or slug, in any case', () => {
    const shell = createShell(DATA, '2026');
    expect(shell.run('open driftengine').effects).toEqual([
      { kind: 'open', url: 'https://driftengine.dev' },
    ]);
    expect(shell.run('open Car Droid').effects).toEqual([
      { kind: 'open', url: 'https://cardroid.cc' },
    ]);
    const unknown = shell.run('open nothing');
    expect(unknown.effects).toEqual([]);
    expect(unknown.output.join(' ')).toContain('numen');
  });

  test('theme and lang ask the page to change', () => {
    const shell = createShell(DATA, '2026');
    expect(shell.run('theme dark').effects).toEqual([{ kind: 'theme', to: 'dark' }]);
    expect(shell.run('lang it').effects).toEqual([{ kind: 'lang', to: 'it' }]);
  });

  test('an unknown command answers in the style of its era', () => {
    expect(createShell(DATA, '2005').run('nope').output.join(' ')).toContain(
      'Bad command or file name',
    );
    expect(createShell(DATA, '2026').run('nope').output.join(' ')).toContain(
      'command not found: nope',
    );
  });

  test('typing builds a line and Enter runs it', () => {
    const shell = createShell(DATA, '2026');
    for (const k of [...'thema', 'Backspace', 'e', ' ', ...'dark']) shell.key(k);
    expect(shell.input).toBe('theme dark');
    expect(shell.key('Enter')).toEqual([{ kind: 'theme', to: 'dark' }]);
    expect(shell.input).toBe('');
    expect(shell.lines.some((l) => l.includes('theme dark'))).toBe(true);
  });

  test('clear empties the screen', () => {
    const shell = createShell(DATA, '2026');
    shell.run('help');
    shell.run('clear');
    expect(shell.lines).toEqual([]);
  });

  test('every answer in both languages passes the privacy scan', () => {
    const terms = loadTerms(process.env, join(import.meta.dirname, '../../.local/forbidden.txt'));
    if (terms === null) return;
    for (const lang of ['en', 'it'] as const) {
      for (const era of DATA.eras) {
        const shell = createShell({ ...DATA, lang }, era);
        for (const command of [...COMMANDS, 'nope', 'open x', 'story', 'story 2010']) {
          const out = shell.run(command).output.join('\n');
          expect(scanText(`shell:${command}`, out, terms), `${lang} ${era} ${command}`).toEqual([]);
        }
      }
    }
  });
});

describe('the shell on the 404', () => {
  test('cd goes to a page, in the visitor’s language', () => {
    expect(createShell(DATA, '2026').run('cd /').effects).toEqual([{ kind: 'go', url: '/' }]);
    expect(createShell(DATA, '2026').run('cd writing').effects).toEqual([
      { kind: 'go', url: '/writing/' },
    ]);
    expect(createShell({ ...DATA, lang: 'it' }, '2026').run('cd projects').effects).toEqual([
      { kind: 'go', url: '/it/progetti/' },
    ]);
    expect(createShell(DATA, '2026').run('home').effects).toEqual([{ kind: 'go', url: '/' }]);
  });

  test('it opens with the error still on screen above the prompt', () => {
    const shell = createShell(DATA, '2026', () => new Date(), ['error[E0404]: page not found']);
    expect(shell.lines[0]).toBe('error[E0404]: page not found');
  });
});
