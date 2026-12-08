import { CODE } from '../../content/code.ts';
import { STACK_FROM, STACK_TO } from '../../content/stack.ts';
import { type Chapter, type Content, type Lang, type Strand, nameIn } from '../../content/types.ts';
import type { PageMeta } from '../head.ts';
import { type SafeHtml, html, raw } from '../html.ts';
import { type Say, translator } from '../i18n.ts';
import { artistLink, drawn, withDrawn } from '../drawn.ts';
import type { EraId } from '../../content/types.ts';
import { type IconName, icon } from '../icons.ts';
import { chips, toolsSection } from './tech.ts';
import { sectionPath } from '../site.ts';
import {
  builtOn,
  earlierList,
  featuredProject,
  footer,
  nav,
  pathList,
  postsFor,
  postsList,
  projectsBy,
  workList,
} from './parts.ts';

/** DriftEngine's mark, its three-faced cube, as driftengine.dev draws it (mark.svg), without the tile. */
const DE_MARK =
  '<svg class="de-mark" viewBox="9 5.5 46 53" width="14" height="16" aria-hidden="true" focusable="false"><polygon points="9.48,19 32,32 32,58 9.48,45" fill="#0f5b49"/><polygon points="32,32 54.52,19 54.52,45 32,58" fill="#1c9b7c"/><polygon points="32,6 54.52,19 32,32 9.48,19" fill="#35e0b0"/></svg>';

const DIGITS = html`${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => html`<i>${d}</i>`)}`;

/** Each chapter's icon: what that stretch of years was about. */
const CHAPTER_ICON: Record<EraId, IconName> = {
  '2005': 'gamepad',
  '2007': 'headphones',
  '2010': 'browser',
  '2015': 'plane',
  '2017': 'gear',
  '2023': 'users',
  '2025': 'waveform',
  '2026': 'agent',
};

function chapter(c: Chapter): SafeHtml {
  return html`<section class="chapter" id="y${c.era}" data-era="${c.era}" aria-labelledby="t${c.era}">
<div class="scene"><img src="/images/room/${c.era}-640.webp" srcset="/images/room/${c.era}-640.webp 640w, /images/room/${c.era}.webp 968w" sizes="100vw" width="968" height="1150" alt="" loading="lazy" decoding="async"></div>
<span class="mark" aria-hidden="true">${icon(CHAPTER_ICON[c.era])}</span>
<p class="when">${c.years}, ${c.place}</p>
<h2 id="t${c.era}">${c.title}</h2>
<div class="body">${withDrawn(c.html)}</div>
</section>`;
}

/** What the screen's shell knows: projects, eras, and on the 404 that it is the 404. */
export function shellData(content: Content, lang: Lang, lost = false): string {
  const data = {
    lang,
    ...(lost ? { lost: true } : {}),
    projects: content.projects
      .filter((p) => p.status !== 'earlier' && p.url)
      .map((p) => ({ slug: p.slug, name: nameIn(p.name, lang), url: p.url })),
    eras: content.chapters.filter((c) => c.lang === lang).map((c) => c.era),
  };
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

function stage(chapters: Chapter[], say: Say, lang: Lang): SafeHtml {
  const first = chapters[0]?.era ?? '2026';
  return html`<div class="stage" id="room" data-hint-typing="${say('room.typing')}" data-hint-playing="${say('room.playing')}" data-label-full="${say('room.full')}" data-label-close="${say('room.close')}">
<img class="still" src="/images/room/${first}.webp" srcset="/images/room/${first}-640.webp 640w, /images/room/${first}.webp 952w" sizes="(max-width: 1100px) 100vw, 50vw" alt="" width="952" height="1150" fetchpriority="high">
<div class="stage-note"><ul class="hints"><li data-hint="look">${icon('orbit')}${say('room.look')}</li><li data-hint="type">${icon('keyboard')}${say('room.type')}</li><li class="hint-play" data-hint="play">${icon('piano')}${say('room.play')}</li></ul><p class="mode" aria-live="polite"></p><button class="mute" type="button" hidden aria-pressed="false" data-mute="${say('room.mute')}" data-unmute="${say('room.unmute')}">${icon('volume')}${icon('volume-off')}<span>${say('room.mute')}</span></button><button class="midi" type="button" hidden>${icon('piano')}<span>${say('room.midi')}</span></button></div>
<nav class="rail" aria-label="${say('rail.label')}"><ol>${chapters.map((c, i) => html`<li><a href="#y${c.era}"${i === 0 ? raw(' aria-current="step"') : ''}>${c.era}</a></li>`)}</ol></nav>
<div class="bigyear" aria-hidden="true">${[...first].map((d) => html`<span style="transform:translateY(-${Number(d) * 10}%)">${DIGITS}</span>`)}</div>
<a class="powered" href="https://driftengine.dev" rel="noopener">${raw(DE_MARK)}<span>Powered by DriftEngine</span></a>
${introArt(say, lang)}
</div>`;
}

/** When a technology was part of the work, said in words for screen readers. */
function spanWords(spans: Strand['spans'], lang: Lang): string {
  return spans
    .map(([from, to]) => {
      if (to === from) return lang === 'en' ? `${from}` : `nel ${from}`;
      if (to === null) return lang === 'en' ? `${from} to today` : `dal ${from} a oggi`;
      return lang === 'en' ? `${from} to ${to}` : `dal ${from} al ${to}`;
    })
    .join(', ');
}

/** The technologies over the years, one row each, on the same axis as the chapters. */
function stackChart(stack: Strand[], lang: Lang): SafeHtml {
  const width = STACK_TO + 1 - STACK_FROM;
  const at = (year: number) => ((year - STACK_FROM) / width).toFixed(4);
  // Evenly spaced, so no two labels ever crowd each other, and the last one is today.
  const years = [2005, 2010, 2015, 2020, STACK_TO];
  return html`<figure class="stack-chart">
<ol class="stack">${stack.map(
    (s) =>
      html`<li><span class="name">${nameIn(s.name, lang)}</span><span class="track" aria-hidden="true">${s.spans.map(
        ([from, to]) =>
          html`<span class="span${to === null ? ' open' : ''}" style="--a:${at(from)};--b:${at((to ?? STACK_TO) + 1)}"></span>`,
      )}</span><span class="visually-hidden">${spanWords(s.spans, lang)}</span></li>`,
  )}</ol>
<div class="axis" aria-hidden="true">${years.map((y) => html`<span style="--a:${at(y)}">${y}</span>`)}</div>
</figure>`;
}

function overview(content: Content, lang: Lang): SafeHtml {
  const o = content.overview?.[lang];
  if (!o) return html``;
  return html`<section class="overview" id="overview">
<h2>${o.title}</h2>
<div class="body">${raw(o.html)}</div>
${stackChart(content.stack, lang)}
</section>`;
}

/** Music: the name and the avatar are drawn on the page, never written into it. */
function musicSection(content: Content, lang: Lang, say: Say): SafeHtml {
  const m = content.music?.[lang];
  if (!m) return html``;
  return html`<section class="section music" id="music">
<div class="music-inner">
<canvas class="avatar" width="560" height="560" data-src="/media/m1.bin" aria-hidden="true"></canvas>
<div class="music-text">
<h2>${m.title}</h2>
<p class="alias">${artistLink(drawn('m1', 'mark'), 'alias-mark')}</p>
<ul class="figures">
<li><b>${say('music.listeners.n')}</b> ${say('music.listeners')}</li>
<li><b>${say('music.streams.n')}</b> ${say('music.streams')}</li>
<li><b>40+</b> ${say('music.singles')}</li>
</ul>
<div class="body">${withDrawn(m.html)}</div>
</div>
</div>
</section>`;
}

/** How I work now: the chapter about working with AI agents, between the introduction and 2026. */
function howIWork(content: Content, lang: Lang): SafeHtml {
  const n = content.now?.[lang];
  if (!n) return html``;
  return html`<section class="overview how-i-work" id="how-i-work">
<h2>${n.title}</h2>
<div class="body">${withDrawn(n.html)}</div>
</section>`;
}

/** The first screen, left: the developer, opening the story's text with the page's heading. */
function introDev(say: Say, lang: Lang): SafeHtml {
  return html`<section class="intro-dev" aria-labelledby="who">
<div class="code-bg" aria-hidden="true"><pre>${CODE}

${CODE}</pre></div>
<p class="role">${say('versus.dev')}</p>
<h1 id="who">${say('home.title')}</h1>
<ul class="facts">
<li>${say('versus.dev.since')}</li>
<li>${say('home.now')} <a href="#projects">Numen</a></li>
<li><b>20+</b> ${say('versus.dev.years')}</li>
</ul>
${chips(
  [
    { label: 'Rust', tech: 'rust' },
    { label: 'TypeScript', tech: 'typescript' },
    { label: { en: 'AI agents', it: 'Agenti AI' }, icon: 'agent' },
  ],
  lang,
  say('versus.dev.stackLabel'),
)}
<a class="cue" href="#overview">${say('home.cue')}${icon('arrow-down')}</a>
</section>`;
}

/**
 * The first screen, right: the producer, a dark panel lying over the room and cutting into the
 * text on a diagonal. It stays with the room as the page scrolls and lifts off it, like a dimmer
 * coming up, so the story starts in the room the panel was covering.
 */
function introArt(say: Say, lang: Lang): SafeHtml {
  return html`<span class="intro-veil" aria-hidden="true"></span>
<div class="intro-art">
<video class="loop" muted playsinline loop preload="none" aria-hidden="true" data-src="/media/m2.bin"></video>
<button class="sound" type="button" hidden aria-pressed="false" aria-label="${say('music.sound.on')}" data-on="${say('music.sound.on')}" data-off="${say('music.sound.off')}">${icon('volume')}${icon('volume-off')}</button>
<div class="inner">
<p class="role">${say('versus.artist')}</p>
<div class="who-art">
<canvas class="avatar" width="560" height="560" data-src="/media/m1.bin" aria-hidden="true"></canvas>
${artistLink(drawn('m1', 'mark'))}
</div>
<ul class="facts">
<li><b>${say('music.listeners.n')}</b> ${say('music.listeners')}</li>
<li><b>${say('music.streams.n')}</b> ${say('music.streams')}</li>
<li>${say('versus.artist.since')}</li>
</ul>
${chips([{ label: 'Phonk' }, { label: 'Funk' }, { label: 'Hard dance' }], lang, say('versus.artist.genresLabel'))}
</div>
</div>
<div class="intro-line"><span class="edge" aria-hidden="true"></span></div>`;
}

function story(content: Content, lang: Lang, say: Say): SafeHtml {
  // Newest first: the story starts at today's desk and goes back to the first one.
  const chapters = content.chapters.filter((c) => c.lang === lang).reverse();
  const first = chapters[0]?.era ?? '2026';
  return html`<div class="story" id="story" data-era="${first}">
<script type="application/json" id="shell-data">${raw(shellData(content, lang))}</script>
${stage(chapters, say, lang)}
<div class="story-text">
${introDev(say, lang)}
${overview(content, lang)}
${howIWork(content, lang)}
${chapters.map((c) => chapter(c))}
</div>
</div>`;
}

export function homePage(content: Content, meta: PageMeta): SafeHtml {
  const lang = meta.lang;
  const say = translator(content, lang);
  const numen = projectsBy(content, 'featured')[0];
  return html`${nav(content, meta, 'home')}
<main id="main">
${story(content, lang, say)}
<div class="wrap">
<section class="section" id="projects">
<div class="section-head"><h2>${say('projects.title')}</h2></div>
${
  numen
    ? featuredProject(
        numen,
        content.roles.find((r) => r.featured),
        lang,
        say,
      )
    : ''
}
<h3 class="subhead">${say('projects.now')}</h3>
${workList(projectsBy(content, 'now'), lang)}
<h3 class="subhead">${say('projects.earlier')}</h3>
${earlierList(projectsBy(content, 'earlier'), lang)}
</section>
${toolsSection(lang, say)}
${musicSection(content, lang, say)}
<section class="section" id="experience">
<div class="section-head"><h2>${say('path.title')}</h2></div>
${pathList(content.roles, lang, say('path.unicorn'))}
</section>
<section class="section" id="writing">
<div class="section-head"><h2>${say('writing.latest')}</h2></div>
${postsList(postsFor(content, lang).slice(0, 5))}
<a class="more" href="${sectionPath(lang, 'writing')}">${say('writing.all')}</a>
</section>
</div>
</main>
${footer(content, lang, builtOn(lang))}`;
}
