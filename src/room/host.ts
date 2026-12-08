/**
 * On phones the one live room moves into the chapter being read. This picks the chapter: the
 * box most on screen, or -1 when none is, and the room goes back to its band at the top.
 */
export function bestHost(
  boxes: readonly { top: number; bottom: number }[],
  viewHeight: number,
): number {
  let best = -1;
  let bestSeen = 0;
  boxes.forEach((box, i) => {
    const seen = Math.min(box.bottom, viewHeight) - Math.max(box.top, 0);
    if (seen > bestSeen) {
      best = i;
      bestSeen = seen;
    }
  });
  return best;
}
