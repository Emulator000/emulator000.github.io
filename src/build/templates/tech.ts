import * as simpleIcons from 'simple-icons';
import { TECH, type Tech } from '../../content/tech.ts';
import { type Lang, type Localized, nameIn } from '../../content/types.ts';
import { type SafeHtml, html, raw } from '../html.ts';
import type { Say } from '../i18n.ts';
import { type IconName, icon } from '../icons.ts';

interface SimpleIcon {
  path: string;
  hex: string;
}

/** Brand colours too close to black or white to show on both themes are left to the text colour. */
function usable(hex: string): boolean {
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const luma = 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  return luma > 0.12 && luma < 0.85;
}

function mark(t: Tech): SafeHtml {
  // The marks live in one sprite: the page refers to them instead of carrying 27 paths.
  if (t.logo)
    return raw(
      `<svg class="logo" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false" fill="currentColor"><use href="/images/tech.svg#${t.slug}"/></svg>`,
    );
  if (t.icon) return icon(t.icon);
  return html`<span class="mark" aria-hidden="true">${t.mark ?? ''}</span>`;
}

function brand(t: Tech): string {
  if (!t.logo) return '';
  const si = (simpleIcons as unknown as Record<string, SimpleIcon | undefined>)[t.logo];
  return si && usable(si.hex) ? `--brand:#${si.hex}` : '';
}

/** What I work with: one tile per technology, and what I did with it a click away. */
export function toolsSection(lang: Lang, say: Say): SafeHtml {
  return html`<section class="section tools" id="tools">
<div class="section-head"><h2>${say('tools.title')}</h2></div>
${TECH.map(
  (group) => html`<div class="tech-group">
<h3 class="subhead">${group.title[lang]}</h3>
<ul class="tiles">${group.items.map(
    (t) =>
      html`<li><button class="tile" type="button" aria-expanded="false" aria-controls="tech-${t.slug}"${brand(t) ? raw(` style="${brand(t)}"`) : ''}>${mark(t)}<span class="label">${nameIn(t.name, lang)}</span></button></li>`,
  )}</ul>
<div class="tech-notes">${group.items.map(
    (t) =>
      html`<div class="tech-note" id="tech-${t.slug}"><h4>${nameIn(t.name, lang)}</h4><p>${t.note[lang]}</p></div>`,
  )}</div>
</div>`,
)}
</section>`;
}

/** One entry in a list of technologies or genres: a label, and the mark that goes with it. */
export interface Chip {
  label: string | Localized;
  /** A technology from the list, by slug: its logo, icon or monogram. */
  tech?: string;
  icon?: IconName;
}

const ALL = TECH.flatMap((g) => g.items);

/** Names used in project stacks that are not a technology's own name. */
const STACK_NAMES: Record<string, Chip> = {
  'ai agents': { label: { en: 'AI agents', it: 'Agenti AI' }, icon: 'agent' },
  'on-device ai': { label: { en: 'On-device AI', it: 'AI sul dispositivo' }, tech: 'on-device' },
};

/** A stack written as names (as in the projects) turned into chips with their marks. */
export function stackChips(names: readonly string[]): Chip[] {
  return names.map((name) => {
    const known = STACK_NAMES[name.toLowerCase()];
    if (known) return known;
    const tech = ALL.find((t) => nameIn(t.name, 'en').toLowerCase() === name.toLowerCase());
    return tech ? { label: name, tech: tech.slug } : { label: name };
  });
}

/** A list of technologies (or genres): small chips, each with its mark, never a sentence. */
export function chips(items: readonly Chip[], lang: Lang, label?: string): SafeHtml {
  return html`<ul class="chips"${label ? raw(` aria-label="${label}"`) : ''}>${items.map((c) => {
    const tech = c.tech ? ALL.find((t) => t.slug === c.tech) : undefined;
    const glyph = c.icon ? icon(c.icon) : tech ? mark(tech) : '';
    return html`<li class="chip">${glyph}<span>${typeof c.label === 'string' ? c.label : c.label[lang]}</span></li>`;
  })}</ul>`;
}
