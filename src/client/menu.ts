/**
 * The phone menu: one button folds the links, the language and the theme away, so the bar is a
 * single line. Escape, choosing a link or tapping elsewhere closes it.
 */
export function initMenu(doc: Document): void {
  const nav = doc.querySelector<HTMLElement>('header.nav');
  const button = nav?.querySelector<HTMLButtonElement>('button.menu');
  if (!nav || !button) return;
  const set = (open: boolean) => {
    nav.toggleAttribute('data-open', open);
    button.setAttribute('aria-expanded', String(open));
  };
  button.addEventListener('click', () => set(!nav.hasAttribute('data-open')));
  nav.querySelector('ul')?.addEventListener('click', (e) => {
    if (e.target instanceof Element && e.target.closest('a')) set(false);
  });
  doc.addEventListener('click', (e) => {
    if (nav.hasAttribute('data-open') && e.target instanceof Node && !nav.contains(e.target))
      set(false);
  });
  doc.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !nav.hasAttribute('data-open')) return;
    set(false);
    button.focus();
  });
}
