import { parse as parseYaml } from 'yaml';

/** Figures a post can draw from a fenced block: a `chart` of numbers and a `flow` of steps. */

const escape = (text: unknown): string =>
  String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

interface ChartSpec {
  title: string;
  unit: string;
  series: string[];
  rows: [string | number, ...number[]][];
  source?: string;
  href?: string;
  /** Show every value with its sign: for changes, where up and down both matter. */
  signed: boolean;
}

function readChart(text: string): ChartSpec {
  const fail = (reason: string): never => {
    throw new Error(`chart: ${reason}`);
  };
  const data = (parseYaml(text) ?? {}) as Record<string, unknown>;
  const title = typeof data.title === 'string' ? data.title : fail('needs a title');
  const series = Array.isArray(data.series) ? data.series.map(String) : fail('needs series');
  const rows = Array.isArray(data.rows) ? data.rows : fail('needs rows, one list per row');
  for (const row of rows) {
    if (!Array.isArray(row) || row.length !== series.length + 1)
      fail(`each row is a label and ${series.length} value(s)`);
    if ((row as unknown[]).slice(1).some((v) => typeof v !== 'number')) fail('values are numbers');
  }
  return {
    title,
    unit: typeof data.unit === 'string' ? data.unit : '',
    series,
    rows: rows as ChartSpec['rows'],
    source: typeof data.source === 'string' ? data.source : undefined,
    href: typeof data.href === 'string' ? data.href : undefined,
    signed: data.signed === true,
  };
}

/**
 * A chart as a table: every number is in the page as text, and each bar is as long as its value
 * against the largest in the chart. With a negative value anywhere, bars grow both ways from the
 * middle, and every value carries its sign.
 */
export function chartHtml(text: string): string {
  const spec = readChart(text);
  const values = spec.rows.flatMap((row) => row.slice(1) as number[]);
  const diverging = values.some((v) => v < 0);
  const max = Math.max(...values.map(Math.abs)) || 1;
  const show = (v: number) =>
    `${diverging || spec.signed ? (v < 0 ? '−' : '+') : ''}${Math.abs(v)}${spec.unit}`;
  const cell = (v: number) =>
    `<td><span class="bar${v < 0 ? ' below' : ''}" style="--v:${Number((Math.abs(v) / max).toFixed(4))}"></span><span class="value">${escape(show(v))}</span></td>`;
  const head = `<thead><tr><td></td>${spec.series.map((s) => `<th scope="col">${escape(s)}</th>`).join('')}</tr></thead>`;
  const body = `<tbody>${spec.rows
    .map(
      ([label, ...cells]) =>
        `<tr><th scope="row">${escape(label)}</th>${(cells as number[]).map(cell).join('')}</tr>`,
    )
    .join('')}</tbody>`;
  const source = spec.source
    ? `<p class="source">${spec.href ? `<a href="${escape(spec.href)}" rel="noopener">${escape(spec.source)}</a>` : escape(spec.source)}</p>`
    : '';
  return `<figure class="chart${diverging ? ' diverging' : ''}"><figcaption>${escape(spec.title)}</figcaption><table data-series="${spec.series.length}">${head}${body}</table>${source}</figure>\n`;
}

/** A flow of steps, one per line as `Name: what happens there`, as an ordered list. */
export function flowHtml(text: string): string {
  const steps = text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const at = line.indexOf(':');
      if (at < 1) throw new Error(`flow: each step is "Name: what happens", not "${line}"`);
      return `<li><b>${escape(line.slice(0, at).trim())}</b><span>${escape(line.slice(at + 1).trim())}</span></li>`;
    });
  return `<ol class="flow">${steps.join('')}</ol>\n`;
}
