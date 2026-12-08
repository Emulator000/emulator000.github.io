/**
 * What I work with: every technology is a button, and its note opens under its group.
 * Without the script all the notes are simply there to read; with it, one opens at a time.
 */
export function initTech(doc: Document): void {
  for (const group of doc.querySelectorAll<HTMLElement>('.tech-group')) {
    const tiles = [...group.querySelectorAll<HTMLButtonElement>('button.tile')];
    const noteOf = (tile: HTMLButtonElement) =>
      doc.getElementById(tile.getAttribute('aria-controls') ?? '');
    const close = (tile: HTMLButtonElement) => {
      tile.setAttribute('aria-expanded', 'false');
      const note = noteOf(tile);
      if (note) note.hidden = true;
    };
    for (const tile of tiles) {
      close(tile);
      tile.addEventListener('click', () => {
        const open = tile.getAttribute('aria-expanded') === 'true';
        for (const other of tiles) close(other);
        if (open) return;
        tile.setAttribute('aria-expanded', 'true');
        const note = noteOf(tile);
        if (note) note.hidden = false;
      });
    }
    group.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const open = tiles.find((t) => t.getAttribute('aria-expanded') === 'true');
      if (!open) return;
      close(open);
      open.focus();
    });
    group.dataset.ready = '';
  }
}
