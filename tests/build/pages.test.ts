import { describe, expect, test } from 'vitest';
import { loadSite } from '../../src/build/load.ts';
import { routes } from '../../src/build/routes.ts';

const ASSETS = { css: ['/assets/site.css'], entry: '/assets/main.js' };

describe('pages', async () => {
  const content = await loadSite();
  const list = routes(content);
  const render = (path: string) => {
    const route = list.find((r) => r.path === path);
    if (!route) throw new Error(`no route ${path}`);
    return route.render(content, ASSETS);
  };
  const home = render('/');

  test('Numen comes before every other project', () => {
    const projects = home.slice(home.indexOf('id="projects"'));
    expect(projects.indexOf('Numen')).toBeGreaterThan(-1);
    expect(projects.indexOf('Numen')).toBeLessThan(projects.indexOf('DriftEngine'));
  });

  test('the first screen is a split: the developer against the producer', () => {
    const text = home.slice(home.indexOf('class="story-text"'));
    const stage = home.slice(home.indexOf('class="stage"'), home.indexOf('class="story-text"'));
    // The developer opens the story's text, with the page's only top heading.
    expect(text.indexOf('class="intro-dev"')).toBeGreaterThan(-1);
    expect(text.indexOf('class="intro-dev"')).toBeLessThan(text.indexOf('id="overview"'));
    expect(home.match(/<h1[\s>]/g)).toHaveLength(1);
    expect(text).toMatch(/class="intro-dev".*<h1/s);
    // The producer lies over the room, and lifts off it as the reader scrolls.
    expect(stage).toMatch(/class="intro-art".*data-src="\/media\/m1.bin".*class="drawn mark"/s);
    expect(stage).not.toContain('class="vs"');
    expect(stage).toContain('class="edge"');
    expect(home).not.toContain('class="versus"');
    expect(home).not.toContain('class="hello"');
    const it = render('/it/');
    expect(it).toContain('Sviluppatore');
    expect(it).toContain('Produttore');
  });

  test('technology lists are chips with their marks, never a sentence', () => {
    const dev = home.slice(home.indexOf('class="intro-dev"'), home.indexOf('id="overview"'));
    expect(dev).not.toContain('Rust, TypeScript');
    expect(dev).toMatch(
      /<ul class="chips"[^>]*>.*<use href="\/images\/tech.svg#rust"\/>.*Rust.*TypeScript.*AI agents/s,
    );
    const art = home.slice(home.indexOf('class="intro-art"'), home.indexOf('class="intro-line"'));
    expect(art).toMatch(/<ul class="chips"[^>]*>.*Phonk.*Funk.*Hard dance/s);
    const it = render('/it/');
    expect(it).toContain('Agenti AI');
    // Each current project lists its stack as chips, one per technology.
    const work = render('/projects/').match(/<ul class="work">.*?<\/ul>\s*<h2/s)![0];
    const rows = [
      ...work.matchAll(/<li>.*?<\/li>\n<\/ul><\/div>|<li>[\s\S]*?<\/li>(?=\n<li>|<\/ul>)/g),
    ];
    expect(work).not.toMatch(/TypeScript, WebGPU/);
    expect(work.match(/class="chip"/g)!.length).toBeGreaterThanOrEqual(8);
    expect(rows.length).toBeGreaterThan(0);
  });

  test('every drawing of the music name links to Spotify for people, and to the page for crawlers', async () => {
    const { OUT } = await import('../../src/content/drawn.ts');
    for (const page of [home, render('/it/')]) {
      const links = [
        ...page.matchAll(
          /<a[^>]*data-out="([0-9a-f]+)"[^>]*>(?:(?!<\/a>).)*?href="[^"]*#dn-m[14]"/gs,
        ),
      ];
      // The hero, the music section, the 2025 chapter and the music text.
      expect(links.length).toBeGreaterThanOrEqual(4);
      for (const [tag, code] of links) {
        expect(code).toBe(OUT.spotify);
        expect(tag).toMatch(/href="#music"/);
        expect(tag).toMatch(/aria-label="Spotify"/);
      }
      expect(page).not.toMatch(/open\.spotify\.com\/artist\/2V/);
    }
  });

  test('behind the producer, the set plays as a silent loop with nothing a crawler could index', () => {
    const art = home.slice(home.indexOf('class="intro-art"'), home.indexOf('class="intro-line"'));
    const video = art.match(/<video[^>]*>/)![0];
    for (const attr of [
      'class="loop"',
      'muted',
      'playsinline',
      'loop',
      'aria-hidden="true"',
      'data-src="/media/m2.bin"',
    ])
      expect(video).toContain(attr);
    expect(video).not.toMatch(/\ssrc=/);
  });

  test('behind the developer, real Rust drifts by, hidden from readers and from selection', () => {
    const dev = home.slice(home.indexOf('class="intro-dev"'), home.indexOf('id="overview"'));
    expect(dev).toMatch(/<div class="code-bg" aria-hidden="true"><pre>/);
    // Twice, so the drift loops without a seam.
    expect(dev.match(/fn validate_policy_coverage/g)).toHaveLength(2);
    expect(dev.indexOf('class="code-bg"')).toBeLessThan(dev.indexOf('<h1'));
  });

  test('on phones every chapter shows its own desk: a picture of its era, loaded only when near', () => {
    for (const era of ['2026', '2025', '2023', '2017', '2015', '2010', '2007', '2005']) {
      const start = home.indexOf(`<section class="chapter" id="y${era}"`);
      const chapter = home.slice(start, home.indexOf('</section>', start));
      expect(chapter, era).toContain(
        `<div class="scene"><img src="/images/room/${era}-640.webp" srcset="/images/room/${era}-640.webp 640w, /images/room/${era}.webp 968w" sizes="100vw" width="968" height="1150" alt="" loading="lazy" decoding="async">`,
      );
    }
  });

  test('the full-screen button is the room’s own: the page carries only its words', () => {
    // It works only where the room runs, so the room's script makes it; nothing of it loads first.
    expect(home).not.toContain('class="expand"');
    expect(home).toContain('data-label-full="Full screen" data-label-close="Close"');
    expect(render('/it/')).toContain('data-label-full="Schermo intero" data-label-close="Chiudi"');
    expect(render('/404.html')).toContain('data-label-full="Full screen" data-label-close="Close"');
  });

  test('the 404 page shows today’s desk from the front, its screen showing the error', () => {
    const lost = render('/404.html');
    expect(lost).toMatch(/<div class="stage" id="room" data-screen="404"[ >]/);
    // Its layout is its own: carried in the page, not in the stylesheet every page loads.
    expect(lost).toMatch(/<style>\.lost\{[^<]*\.lost \.stage\{[^<]*<\/style>/);
    expect(home).not.toContain('class="lost"');
    expect(lost).toContain('<img class="still" src="/images/room/404.webp"');
    expect(lost).toContain('<h1>Nothing here</h1>');
  });

  test('every chapter opens with its own icon, above the date line', () => {
    const icons = new Map<string, string>();
    for (const [, era, name] of home.matchAll(
      /<section class="chapter" id="y(\d{4})"[^>]*>\s*(?:<div class="scene">.*?<\/div>\s*)?<span class="mark" aria-hidden="true"><svg class="icon icon-([a-z-]+)"[^]*?<\/span>\s*<p class="when">/g,
    ))
      icons.set(era!, name!);
    expect([...icons.keys()]).toEqual([
      '2026',
      '2025',
      '2023',
      '2017',
      '2015',
      '2010',
      '2007',
      '2005',
    ]);
    expect(new Set(icons.values()).size).toBe(8);
    expect(icons.get('2025')).toBe('waveform');
    expect(icons.get('2007')).toBe('headphones');
  });

  test('the developer side says 20+ years of experience, under the current role', () => {
    for (const [page, line] of [
      [home, '<li><b>20+</b> years of experience</li>'],
      [render('/it/'), '<li><b>20+</b> anni di esperienza</li>'],
    ] as const) {
      const start = page.indexOf('class="intro-dev"');
      const dev = page.slice(start, page.indexOf('</section>', start));
      expect(dev).toContain(line);
      expect(dev.indexOf(line)).toBeGreaterThan(dev.indexOf('Numen</a></li>'));
    }
  });

  test('the streams count shows on both the first screen and the music section', () => {
    for (const page of [home, render('/it/')]) {
      const art = page.slice(page.indexOf('class="intro-art"'), page.indexOf('class="intro-line"'));
      const music = page.slice(page.indexOf('id="music"'));
      expect(art).toContain('<b>50M+</b>');
      expect(music).toContain('<b>50M+</b>');
    }
  });

  test('track names are drawn like the music name, never written', () => {
    for (const route of list)
      expect(route.render(content, ASSETS), route.path).not.toMatch(/\bdivine\b/i);
    expect(home).toMatch(/href="[^"]*#dn-m5"/);
  });

  test('the set plays silent, with a switch to turn its sound on', () => {
    for (const [page, label] of [
      [home, 'Turn the sound on'],
      [render('/it/'), 'Attiva l’audio'],
    ] as const) {
      const art = page.slice(page.indexOf('class="intro-art"'), page.indexOf('class="intro-line"'));
      expect(art).toMatch(/<video class="loop" muted /);
      expect(art).toContain(
        `<button class="sound" type="button" hidden aria-pressed="false" aria-label="${label}"`,
      );
    }
  });

  test('the menu has Experience and Contact, and both land somewhere on every page', () => {
    for (const [route, labels] of [
      ['/', ['Story', 'Projects', 'Music', 'Experience', 'Writing', 'Contact']],
      ['/it/', ['Storia', 'Progetti', 'Musica', 'Esperienza', 'Articoli', 'Contatti']],
    ] as const) {
      const page = render(route);
      const menu = page.slice(page.indexOf('<header class="nav'), page.indexOf('</header>'));
      const items = [...menu.matchAll(/<li[^>]*><a href="([^"]+)"[^>]*>([^<]+)<\/a><\/li>/g)];
      expect(items.map((m) => m[2])).toEqual(labels);
      // In the order the sections come on the page.
      expect(items[3]![1]).toBe(`${route}#experience`);
      expect(items[5]![1]).toBe('#contact');
      expect(page).toMatch(
        new RegExp(
          `<section class="section" id="experience">\\s*<div class="section-head"><h2>${labels[3]}</h2>`,
        ),
      );
    }
    expect(render('/projects/')).toContain('<footer class="footer wrap" id="contact">');
  });

  test('on phones the menu folds behind one button that says what it controls', () => {
    for (const route of ['/', '/it/', '/projects/']) {
      const page = render(route);
      const nav = page.slice(page.indexOf('<header class="nav'), page.indexOf('</header>'));
      expect(nav, route).toMatch(
        /<button class="menu" type="button" aria-expanded="false" aria-controls="menu" aria-label="Menu">/,
      );
      expect(nav, route).toContain('<ul id="menu">');
    }
  });

  test('the work list marks the companies that became Italian unicorns', () => {
    for (const [page, label] of [
      [home, 'Italian unicorn'],
      [render('/it/'), 'Unicorno italiano'],
    ] as const) {
      const path = page.slice(
        page.indexOf('<ol class="path">'),
        page.indexOf('</ol>', page.indexOf('<ol class="path">')),
      );
      const items = path.split('<li').slice(1);
      const marked = items.filter((li) => li.includes(`<span class="unicorn">${label}</span>`));
      expect(marked.map((li) => li.match(/<h3>(?:<a[^>]*>)?([^<]+)/)?.[1]?.trim())).toEqual([
        'Exein',
        'Prima',
        'Facile.it',
      ]);
    }
  });

  test('the room credits its engine, with its mark and a link', () => {
    const stage = home.slice(home.indexOf('class="stage"'), home.indexOf('class="story-text"'));
    expect(stage).toMatch(
      /<a class="powered" href="https:\/\/driftengine\.dev"[^>]*>.*<svg class="de-mark".*Powered by DriftEngine/s,
    );
  });

  test('the story starts today and goes back to 2005', () => {
    const order = ['2026', '2025', '2023', '2017', '2015', '2010', '2007', '2005'];
    const chapters = order.map((era) => home.indexOf(`id="y${era}"`));
    const rail = order.map((era) => home.indexOf(`href="#y${era}"`, home.indexOf('class="rail"')));
    expect([...chapters].sort((a, b) => a - b)).toEqual(chapters);
    expect([...rail].sort((a, b) => a - b)).toEqual(rail);
    expect(home).toContain('<a href="#y2026" aria-current="step">');
    expect(home).toContain('class="story" id="story" data-era="2026"');
    expect(home).toContain('src="/images/room/2026.webp"');
    expect(home).toContain('class="cue" href="#overview"');
  });

  test('the nav switches theme and language with icons, and names both for screen readers', () => {
    const nav = home.slice(home.indexOf('<header'), home.indexOf('</header>'));
    expect(nav).toMatch(/<button class="theme"[^>]*aria-label="[^"]+"[^>]*>.*icon-moon.*icon-sun/s);
    expect(nav).toMatch(/hreflang="it"[^>]*>.*icon-globe.*IT/s);
  });

  test('the home nav takes the colours of the first chapter it sits on', () => {
    expect(home).toContain('<header class="nav" data-era="2026">');
  });

  test('the footer links carry their icons', () => {
    const footer = home.slice(home.indexOf('<footer'));
    for (const name of ['mail', 'github', 'linkedin', 'rss'])
      expect(footer).toContain(`icon-${name}`);
  });

  test('an introduction comes between the opening and the first chapter', () => {
    const hello = home.indexOf('class="intro-dev"');
    const overview = home.indexOf('class="overview"');
    expect(overview).toBeGreaterThan(hello);
    expect(overview).toBeLessThan(home.indexOf('id="y2026"'));
    expect(home).toContain('id="overview"');
    expect(render('/it/')).toContain('In breve');
  });

  test('the timeline’s year labels are evenly spaced, so they never overlap', () => {
    const axis = home.slice(
      home.indexOf('class="axis"'),
      home.indexOf('</div>', home.indexOf('class="axis"')),
    );
    const years = [...axis.matchAll(/>(\d{4})</g)].map((m) => Number(m[1]));
    expect(years).toEqual([2005, 2010, 2015, 2020, 2026]);
  });

  test('how I work now comes right after the introduction, before 2026', () => {
    const now = home.indexOf('id="how-i-work"');
    expect(now).toBeGreaterThan(home.indexOf('id="overview"'));
    expect(now).toBeLessThan(home.indexOf('id="y2026"'));
    expect(render('/it/')).toContain('Lavorare con gli agenti AI');
  });

  test('the technology timeline reads as text too', () => {
    const chart = home.slice(
      home.indexOf('class="stack"'),
      home.indexOf('</ol>', home.indexOf('class="stack"')),
    );
    expect(chart).toContain('Rust');
    expect(chart).toMatch(/<span class="visually-hidden">2017 to today<\/span>/);
    const it = render('/it/');
    expect(it).toMatch(/<span class="visually-hidden">dal 2017 a oggi<\/span>/);
  });

  test('what I work with sits between the projects and the work', () => {
    const tools = home.indexOf('id="tools"');
    expect(tools).toBeGreaterThan(home.indexOf('id="projects"'));
    expect(tools).toBeLessThan(home.indexOf('id="experience"'));
    expect(render('/it/')).toContain('Le tecnologie che uso');
  });

  test('every technology is a button with a mark that opens its own note', () => {
    const tools = home.slice(home.indexOf('id="tools"'), home.indexOf('id="experience"'));
    const tiles = [
      ...tools.matchAll(
        /<button class="tile"[^>]*aria-controls="(tech-[a-z-]+)"[^>]*>(.*?)<\/button>/gs,
      ),
    ];
    expect(tiles.length).toBeGreaterThan(25);
    for (const [, id, inner] of tiles) {
      expect(inner, id).toMatch(/<svg|class="mark"/);
      expect(tools, id).toMatch(new RegExp(`id="${id}"[^>]*>.*?<p>[^<]{8,}`, 's'));
    }
    expect(tools).toContain('aria-expanded="false"');
  });

  test('music has its own section, with the name drawn and no image file to index', () => {
    const music = home.slice(
      home.indexOf('id="music"'),
      home.indexOf('</section>', home.indexOf('id="music"')),
    );
    expect(music).toContain('class="drawn');
    expect(music).toContain('data-src="/media/m1.bin"');
    expect(music).not.toMatch(/<img/);
    expect(music).not.toContain('{{');
    // 2007 was another name: the figures under the name start in 2025.
    expect(music.slice(0, music.indexOf('class="body"'))).not.toContain('2007');
    expect(home).toMatch(/class="intro-art".*href="#music"[^>]*>.*?class="drawn/s);
    expect(render('/it/')).toContain('id="music"');
  });

  test('every chapter can be linked to by its year', () => {
    for (const era of ['2005', '2007', '2010', '2015', '2017', '2023', '2025', '2026']) {
      expect(home).toContain(`id="y${era}"`);
      expect(home).toContain(`href="#y${era}"`);
    }
  });

  test('the Italian pages name generic things in Italian', () => {
    const it = render('/it/');
    expect(it).toContain('Librerie Rust');
    expect(it).toContain('Bot Telegram');
    expect(it).toContain('Agenzie web a Dublino');
    expect(it).not.toContain('Agencies in Dublin');
    expect(home).toContain('Rust libraries');
    expect(home).toContain('Web agencies in Dublin');
  });

  test('no page prints an object where text should be', () => {
    for (const route of list)
      expect(route.render(content, ASSETS), route.path).not.toContain('[object Object]');
  });

  test('the design system page shows every icon with its name', async () => {
    const { ICON_NAMES } = await import('../../src/build/icons.ts');
    const system = render('/system/');
    for (const name of ICON_NAMES)
      expect(system, name).toMatch(new RegExp(`icon-${name}".*?<code>${name}</code>`, 's'));
  });

  test('a drawn name never leaves its punctuation alone at the start of a line', () => {
    const music = home.slice(home.indexOf('id="music"'));
    expect(music).toMatch(/<span class="nowrap"><svg class="drawn inline"[^]*?<\/svg>,<\/span>/);
  });

  test('each drawn name is defined once, in the page or in the names file, wherever it appears', async () => {
    const { NAMES } = await import('../../src/build/drawn.ts');
    for (const route of list) {
      const page = route.render(content, ASSETS);
      for (const [, key] of page.matchAll(/href="#dn-(m\d+)"/g))
        expect(page.match(new RegExp(`id="dn-${key}"`, 'g')), `${route.path} ${key}`).toHaveLength(
          1,
        );
      for (const [, file, key] of page.matchAll(/href="(\/media\/[^"#]+)#dn-(m\d+)"/g)) {
        expect(file).toBe(NAMES.path);
        expect(NAMES.body.match(new RegExp(`id="dn-${key}"`, 'g')), key).toHaveLength(1);
      }
    }
    expect(home.match(/href="#dn-m1"/g)!.length).toBeGreaterThanOrEqual(2);
  });

  test('only the first screen’s drawn name is in the page; the others come from one cached file', async () => {
    const { NAMES } = await import('../../src/build/drawn.ts');
    expect(NAMES.path).toMatch(/^\/media\/n-[0-9a-f]{8}\.svg$/);
    expect(NAMES.body).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"><defs>/);
    for (const page of [home, render('/it/')]) {
      expect(page).toContain('id="dn-m1"');
      for (const key of ['m2', 'm3', 'm4', 'm5']) {
        expect(page).not.toContain(`id="dn-${key}"`);
        expect(page).toContain(`href="${NAMES.path}#dn-${key}"`);
      }
    }
  });

  test('no page shows a drawn-name placeholder as text', () => {
    for (const route of list)
      expect(route.render(content, ASSETS), route.path).not.toMatch(/\{\{m\d+\}\}/);
  });

  test('project previews are whole and sharp: 16:10, with a 2x source', () => {
    const projects = render('/projects/');
    const imgs = [...projects.matchAll(/<img[^>]*\/images\/projects\/[^>]*>/g)].map((m) => m[0]);
    expect(imgs.length).toBeGreaterThan(5);
    for (const img of imgs) {
      expect(img).toMatch(
        /srcset="\/images\/projects\/[a-z]+-800\.webp 800w, \/images\/projects\/[a-z]+-1600\.webp 1600w"/,
      );
      expect(img).toContain('width="1600" height="1000"');
    }
  });

  test('every preview the pages name exists in both sizes', async () => {
    const { existsSync } = await import('node:fs');
    for (const p of content.projects.filter((x) => x.preview))
      for (const size of [800, 1600])
        expect(existsSync(`public${p.preview}-${size}.webp`), `${p.slug} ${size}`).toBe(true);
  });

  test('earlier projects have no pictures', () => {
    expect(home).toContain('class="earlier"');
    const earlier = home.slice(home.indexOf('class="earlier"'));
    expect(earlier.slice(0, earlier.indexOf('</ul>'))).not.toContain('<img');
  });

  test('the email address is never in the page as plain text', () => {
    expect(home).toContain('class="email"');
    expect(home).not.toContain('mailto:');
    expect(home).not.toContain('dario.cancelliere@gmail.com');
  });

  test('the Italian home is in Italian and links back to English', () => {
    const it = render('/it/');
    expect(it).toContain('<html lang="it">');
    expect(it).toContain('Il mio lavoro in breve');
    expect(it).toContain('href="/" hreflang="en"');
  });

  test('a post page shows its title and body', () => {
    const post = render('/writing/cache-structs-in-rust/');
    expect(post).toContain('<h1>How to cache structs in Rust</h1>');
    expect(post).toContain('<pre><code');
  });

  test('the Italian writing index also lists English posts without a translation', () => {
    const it = render('/it/scritti/');
    expect(it).toContain('href="/writing/cache-structs-in-rust/"');
    expect(it).toContain('href="/it/scritti/la-separazione-di-un-monolite/"');
  });
});

test('headings never skip a level on the projects pages', async () => {
  const { loadSite } = await import('../../src/build/load.ts');
  const { routes } = await import('../../src/build/routes.ts');
  const content = await loadSite();
  for (const path of ['/projects/', '/it/progetti/']) {
    const page = routes(content)
      .find((r) => r.path === path)!
      .render(content, { css: [], entry: '' });
    const levels = [...page.matchAll(/<h([1-6])[\s>]/g)].map((m) => Number(m[1]));
    levels.forEach((level, i) => {
      if (i > 0) expect(level - levels[i - 1]!, `${path} heading ${i}`).toBeLessThanOrEqual(1);
    });
  }
});
