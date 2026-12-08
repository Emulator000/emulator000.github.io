import type { StoryProgress } from '../client/story.ts';

/** Without the live room, the stage shows one still per era and swaps it as the reader moves. */
export function startStills(stage: HTMLElement): () => void {
  const img = stage.querySelector<HTMLImageElement>('img.still');
  if (!img) return () => {};
  let shown = '';
  const onProgress = (event: Event) => {
    const { era } = (event as CustomEvent<StoryProgress>).detail;
    if (era === shown) return;
    shown = era;
    img.srcset = `/images/room/${era}-640.webp 640w, /images/room/${era}.webp 952w`;
    img.src = `/images/room/${era}.webp`;
  };
  addEventListener('story:progress', onProgress);
  return () => removeEventListener('story:progress', onProgress);
}
