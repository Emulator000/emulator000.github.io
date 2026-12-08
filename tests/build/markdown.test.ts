import { describe, expect, test } from 'vitest';
import { parseMarkdown } from '../../src/build/markdown.ts';

const html = (body: string) => parseMarkdown(body).html;

describe('charts in a post', () => {
  const chart = html(
    [
      '```chart',
      'title: Use goes up, trust goes down',
      'unit: "%"',
      'series: [Use or plan to use AI, Trust its accuracy]',
      'rows:',
      '  - [2023, 70, 42]',
      '  - [2025, 84, 33]',
      'source: Stack Overflow Developer Survey',
      'href: https://survey.stackoverflow.co/2025/ai',
      '```',
    ].join('\n'),
  );

  test('a chart block becomes a figure with a real table, so the numbers can be read aloud', () => {
    expect(chart).toMatch(/^<figure class="chart">/);
    expect(chart).toContain('<figcaption>Use goes up, trust goes down');
    expect(chart).toContain('<th scope="col">Use or plan to use AI</th>');
    expect(chart).toContain('<th scope="row">2023</th>');
    expect(chart).toContain('<span class="value">84%</span>');
  });

  test('each bar is as long as its value, against the largest in the chart', () => {
    expect(chart).toContain('style="--v:0.8333"');
    expect(chart).toContain('style="--v:1"');
  });

  test('the source is named and linked', () => {
    expect(chart).toContain(
      '<a href="https://survey.stackoverflow.co/2025/ai" rel="noopener">Stack Overflow Developer Survey</a>',
    );
  });

  test('negative values are drawn the other way from the middle, and say so', () => {
    const diverging = html(
      [
        '```chart',
        'title: Expected and measured',
        'unit: "%"',
        'series: [Change in time taken]',
        'rows:',
        '  - [Expected, -24]',
        '  - [Measured, 19]',
        'source: METR',
        '```',
      ].join('\n'),
    );
    expect(diverging).toContain('<figure class="chart diverging">');
    expect(diverging).toContain('class="bar below" style="--v:1"');
    expect(diverging).toContain('<span class="value">−24%</span>');
    expect(diverging).toContain('<span class="value">+19%</span>');
  });

  test('a signed chart shows its changes with their sign, even when all of them are up', () => {
    const changes = html(
      [
        '```chart',
        'title: Change',
        'unit: "%"',
        'signed: true',
        'series: [Change]',
        'rows:',
        '  - [Pull requests, 98]',
        '```',
      ].join('\n'),
    );
    expect(changes).toContain('<span class="value">+98%</span>');
    expect(changes).toContain('<figure class="chart">');
  });

  test('a broken chart fails the build instead of shipping half a figure', () => {
    expect(() => html('```chart\ntitle: x\nrows: nope\n```')).toThrow(/chart/);
  });
});

describe('a flow in a post', () => {
  const flow = html(
    [
      '```flow',
      'Spec: what and why, before any code',
      'Plan: small steps',
      'Review: an agent, then me',
      '```',
    ].join('\n'),
  );

  test('becomes an ordered list of steps, each with its name and what happens there', () => {
    expect(flow).toMatch(/^<ol class="flow">/);
    expect(flow.match(/<li>/g)).toHaveLength(3);
    expect(flow).toContain('<li><b>Spec</b><span>what and why, before any code</span></li>');
  });

  test('other code blocks stay code', () => {
    expect(html('```rust\nfn main() {}\n```')).toContain('<pre><code class="language-rust">');
  });
});
