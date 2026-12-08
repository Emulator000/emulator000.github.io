import { startStills } from '../room/stills.ts';
import { INTENT_EVENTS, startsAtOnce } from './room-start.ts';
import { initEmail } from './email.ts';
import { initMenu } from './menu.ts';
import { initStory } from './story.ts';
import { initLoops, initMusic } from './music.ts';
import { initOutLinks } from './outlink.ts';
import { initTech } from './tech.ts';
import { initTheme } from './theme.ts';
import { initVersus } from './versus.ts';

initTheme(document);
initMenu(document);
initEmail(document);
initTech(document);
initMusic(document);
initLoops(document);
initOutLinks(document);
initVersus(document);

const stage = document.querySelector<HTMLElement>('.stage');
if (stage) {
  const stopStills = startStills(stage);
  // The boot script in the head already decided, before the first paint, whether the room runs.
  const root = document.documentElement;
  const giveUp = () => root.classList.remove('room');
  if (root.classList.contains('room')) {
    // The engine fetches its WebGPU half itself, after the room's script has run; asked for here,
    // the two come down side by side.
    const backend = () =>
      'gpu' in navigator
        ? Promise.all([
            import('@driftengine/core/dist/render/backend/webgpu/device.js'),
            import('@driftengine/core/dist/render/backend/webgpu/renderer.js'),
          ]).catch(() => undefined)
        : undefined;
    const load = () =>
      Promise.all([import('../room/index.ts'), backend()])
        .then(([m]) => m.mount(stage))
        .then((mounted) => {
          if (mounted) stopStills();
          else giveUp();
        })
        .catch(giveUp);
    const watch = () =>
      new IntersectionObserver(
        (entries, observer) => {
          if (entries.some((e) => e.isIntersecting)) {
            observer.disconnect();
            load();
          }
        },
        { rootMargin: '100% 0px' },
      ).observe(stage);
    const opened = {
      scrollY,
      covered: stage.querySelector('.intro-art') !== null,
      search: location.search,
      hash: location.hash,
    };
    if (startsAtOnce(opened)) watch();
    else {
      const start = () => {
        for (const name of INTENT_EVENTS) removeEventListener(name, start);
        watch();
      };
      for (const name of INTENT_EVENTS) addEventListener(name, start, { passive: true });
    }
  }
}

initStory(document);
