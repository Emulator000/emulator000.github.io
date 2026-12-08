const reverse = (s: string) => [...s].reverse().join('');

/** Puts the address back together from its reversed halves into a working link. */
export function revealEmail(el: HTMLElement): void {
  const user = el.dataset.u;
  const domain = el.dataset.d;
  if (!user || !domain) return;
  const address = `${reverse(user)}@${reverse(domain)}`;
  el.setAttribute('href', `mailto:${address}`);
  el.textContent = address;
}

export function initEmail(doc: Document): void {
  for (const el of doc.querySelectorAll<HTMLElement>('a.email')) revealEmail(el);
}
