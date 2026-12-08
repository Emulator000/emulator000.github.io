import { describe, expect, test } from 'vitest';
import { SafeHtml, attr, html, raw } from '../../src/build/html.ts';

describe('html', () => {
  test('escapes interpolated strings', () => {
    expect(html`<p>${'<a & "b">'}</p>`.value).toBe('<p>&lt;a &amp; &quot;b&quot;&gt;</p>');
  });

  test('escapes single quotes so attribute values stay closed', () => {
    expect(html`<a title='${"it's"}'>`.value).toBe("<a title='it&#39;s'>");
  });

  test('inserts SafeHtml untouched and joins arrays without separators', () => {
    const items = ['a', 'b'].map((x) => html`<li>${x}</li>`);
    expect(html`<ul>${items}</ul>`.value).toBe('<ul><li>a</li><li>b</li></ul>');
  });

  test('renders numbers and drops false, null and undefined', () => {
    expect(html`${3}|${false}|${null}|${undefined}`.value).toBe('3|||');
  });

  test('raw passes markup through', () => {
    expect(html`<div>${raw('<b>x</b>')}</div>`.value).toBe('<div><b>x</b></div>');
    expect(raw('<i>')).toBeInstanceOf(SafeHtml);
  });

  test('attr renders boolean and string attributes', () => {
    expect(attr('hidden', true).value).toBe(' hidden');
    expect(attr('hidden', false).value).toBe('');
    expect(attr('x', undefined).value).toBe('');
    expect(attr('alt', 'a "b"').value).toBe(' alt="a &quot;b&quot;"');
  });
});
