import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, test } from 'vitest';
import { loadTerms, scanDir, scanText } from '../../src/build/privacy.ts';

const TERMS = ['zebrafish'];

describe('scanText', () => {
  test('finds a term whatever the case or separators', () => {
    expect(scanText('a.html', '<p>Hello Zebra-Fish</p>', TERMS)).toHaveLength(1);
    expect(scanText('a.html', 'z e b r a f i s h', TERMS)).toHaveLength(1);
  });

  test('finds a term written with accents', () => {
    expect(scanText('a.txt', 'zébrafîsh', TERMS)).toHaveLength(1);
  });

  test('finds a term split by markup', () => {
    expect(scanText('a.html', 'zebra<b></b>fish', TERMS)).toHaveLength(1);
  });

  test('finds a term inside attributes and scripts', () => {
    expect(scanText('a.html', '<img alt="zebrafish.png">', TERMS)).toHaveLength(1);
    expect(scanText('a.js', 'const x="ZEBRAFISH";', TERMS)).toHaveLength(1);
  });

  test('ignores the letters when they are part of a longer identifier', () => {
    expect(scanText('a.js', 'var xzebrafishy=1', TERMS)).toHaveLength(0);
  });

  test('in a compressed script, single-letter names that meet across brackets are no word', () => {
    const code = 'e.setBindGroup(0,o,[h*em]),u.draw(3)';
    expect(scanText('assets/renderer-DReg9lN4.js', code, ['emu'])).toEqual([]);
    // What somebody wrote is found there as before, whole or with something between its letters.
    for (const said of ['"emu"', '"E.M.U."', '"e-m-u"', '`e m u`', 'h.emu()'])
      expect(scanText('assets/renderer-DReg9lN4.js', `let q=${said};`, ['emu'])).toHaveLength(1);
    // And everywhere else brackets hide nothing.
    for (const file of ['page.html', 'src/main.ts', 'theme.js', 'assets/data-DReg9lN4.json'])
      expect(scanText(file, code, ['emu'])).toHaveLength(1);
  });

  test('reports the term by index, never by its text', () => {
    const [finding] = scanText('a.txt', 'zebrafish', TERMS);
    expect(finding?.term).toBe('#0');
    expect(JSON.stringify(finding)).not.toMatch(/zebra/i);
  });

  test('clean text has no findings', () => {
    expect(scanText('a.txt', 'nothing to see', TERMS)).toEqual([]);
  });
});

describe('scanDir', () => {
  const dir = mkdtempSync(join(tmpdir(), 'scan-'));
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  test('checks file names and text files, and skips binary contents', async () => {
    mkdirSync(join(dir, 'img'));
    writeFileSync(join(dir, 'img/zebrafish.png'), Buffer.from([0, 1, 2]));
    writeFileSync(join(dir, 'clean.html'), '<p>ok</p>');
    writeFileSync(join(dir, 'bad.json'), '{"a":"zebra fish"}');
    const findings = await scanDir(dir, TERMS);
    expect(findings.map((f) => f.file).sort()).toEqual(['bad.json', 'img/zebrafish.png']);
  });
});

describe('loadTerms', () => {
  test('reads newline separated terms and skips comments', () => {
    expect(loadTerms({ SITE_FORBIDDEN_TERMS: 'one\n# note\n\n two ' }, '/nonexistent')).toEqual([
      'one',
      'two',
    ]);
  });

  test('returns null when nothing is configured', () => {
    expect(loadTerms({}, '/nonexistent')).toBeNull();
  });
});
