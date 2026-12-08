export type Theme = 'light' | 'dark';

/** Day for everyone, whatever the system prefers; only the visitor's own choice turns night on. */
export function resolveTheme(stored: string | null, _prefersDark: boolean): Theme {
  if (stored === 'light' || stored === 'dark') return stored;
  return 'light';
}

export function applyTheme(
  theme: Theme,
  root: HTMLElement,
  button: HTMLButtonElement | null,
): void {
  root.dataset.theme = theme;
  if (button) showTheme(button, theme);
  try {
    localStorage.setItem('theme', theme);
  } catch {
    // Storage can be off; the choice then lasts for this page only.
  }
  window.dispatchEvent(new CustomEvent<Theme>('theme:change', { detail: theme }));
}

export function currentTheme(root: HTMLElement): Theme {
  return root.dataset.theme === 'dark' ? 'dark' : 'light';
}

/** The button shows the icon of the theme it switches to, and says so to screen readers. */
function showTheme(button: HTMLElement, theme: Theme): void {
  button.dataset.state = theme;
  button.setAttribute(
    'aria-label',
    (theme === 'dark' ? button.dataset.light : button.dataset.dark) ?? '',
  );
}

/** Shows the theme switch in the nav and makes it work. */
export function initTheme(doc: Document): void {
  const root = doc.documentElement;
  const button = doc.querySelector<HTMLButtonElement>('button.theme');
  if (!button) return;
  const theme = currentTheme(root);
  showTheme(button, theme);
  button.hidden = false;
  button.addEventListener('click', () => {
    applyTheme(currentTheme(root) === 'dark' ? 'light' : 'dark', root, button);
  });
}
