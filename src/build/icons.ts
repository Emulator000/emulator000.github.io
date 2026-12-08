import { type SafeHtml, raw } from './html.ts';

/**
 * The site's icons: a 24 grid, a 1.5 stroke, round ends, and the colour of the text around them.
 * They never carry meaning alone: the link or button they sit in is named by its text or label.
 */
const PATHS = {
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.75v2M12 19.25v2M2.75 12h2M19.25 12h2M5.46 5.46l1.41 1.41M17.13 17.13l1.41 1.41M5.46 18.54l1.41-1.41M17.13 6.87l1.41-1.41"/>',
  moon: '<path d="M19.5 14.6A7.75 7.75 0 0 1 9.4 4.5a7.75 7.75 0 1 0 10.1 10.1Z"/>',
  globe:
    '<circle cx="12" cy="12" r="8.75"/><path d="M3.5 9.25h17M3.5 14.75h17M12 3.25c2.3 2.4 3.5 5.3 3.5 8.75s-1.2 6.35-3.5 8.75c-2.3-2.4-3.5-5.3-3.5-8.75S9.7 5.65 12 3.25Z"/>',
  mail: '<rect x="3.25" y="5.5" width="17.5" height="13" rx="2"/><path d="m3.75 7.25 8.25 6 8.25-6"/>',
  github:
    '<path d="M9 19.5c-4.3 1.3-4.3-2.2-6-2.6M15 21.75v-3.4c0-1 .1-1.4-.5-2 2.8-.3 5.75-1.4 5.75-6.25a4.9 4.9 0 0 0-1.35-3.4 4.5 4.5 0 0 0-.1-3.4s-1.1-.3-3.6 1.35a12.4 12.4 0 0 0-6.4 0C6.3 3 5.2 3.3 5.2 3.3a4.5 4.5 0 0 0-.1 3.4 4.9 4.9 0 0 0-1.35 3.4c0 4.85 2.95 5.95 5.75 6.25-.6.6-.6 1.2-.5 2v3.4"/>',
  linkedin:
    '<rect x="3.25" y="3.25" width="17.5" height="17.5" rx="3"/><path d="M8 10.5v6M8 7.5v.01M12 16.5v-6M12 13.25a2.5 2.5 0 0 1 5 0v3.25"/>',
  rss: '<path d="M4.75 11a8.25 8.25 0 0 1 8.25 8.25M4.75 4.75a14.5 14.5 0 0 1 14.5 14.5"/><circle cx="5.75" cy="18.25" r="1"/>',
  external: '<path d="M7.5 16.5 16.5 7.5M9 7.5h7.5V15"/>',
  'arrow-down': '<path d="M12 4.5v15M6.5 14l5.5 5.5 5.5-5.5"/>',
  'arrow-left': '<path d="M19.5 12h-15M10 6.5 4.5 12l5.5 5.5"/>',
  volume:
    '<path d="M4.25 9.5h3.5l4.5-4v13l-4.5-4h-3.5Z"/><path d="M15.5 9.25a3.9 3.9 0 0 1 0 5.5M18 6.75a7.5 7.5 0 0 1 0 10.5"/>',
  'volume-off':
    '<path d="M4.25 9.5h3.5l4.5-4v13l-4.5-4h-3.5Z"/><path d="m16 9.5 5 5M21 9.5l-5 5"/>',
  piano:
    '<rect x="3.25" y="5.25" width="17.5" height="13.5" rx="1.5"/><path d="M8 5.25v6.5h1.5v-6.5M14.5 5.25v6.5H16v-6.5M8.75 11.75v7M15.25 11.75v7M12 5.25v13.5"/>',
  code: '<path d="M8.5 7 3.5 12l5 5M15.5 7l5 5-5 5M13.5 4.5l-3 15"/>',
  keyboard:
    '<rect x="2.75" y="6.25" width="18.5" height="11.5" rx="2"/><path d="M6.5 10h.01M10 10h.01M13.5 10h.01M17 10h.01M7.5 14h9"/>',
  cpu: '<rect x="6.25" y="6.25" width="11.5" height="11.5" rx="1.5"/><path d="M9.5 9.5h5v5h-5zM9.5 2.75v3.5M14.5 2.75v3.5M9.5 17.75v3.5M14.5 17.75v3.5M2.75 9.5h3.5M2.75 14.5h3.5M17.75 9.5h3.5M17.75 14.5h3.5"/>',
  layers:
    '<path d="m12 3.5 8.75 4.5L12 12.5 3.25 8Z"/><path d="m3.25 12 8.75 4.5 8.75-4.5M3.25 16l8.75 4.5 8.75-4.5"/>',
  cloud:
    '<path d="M7 18.5a4.25 4.25 0 0 1-.6-8.46 5.75 5.75 0 0 1 11.1 1.46A3.5 3.5 0 0 1 17 18.5Z"/>',
  agent:
    '<rect x="4.25" y="7.25" width="15.5" height="11.5" rx="3"/><path d="M12 7.25v-3M12 4.25h.01M9 12v1.5M15 12v1.5M1.75 12v3M22.25 12v3"/>',
  orbit:
    '<path d="M19.75 12a7.75 7.75 0 0 1-14.2 4.3M4.25 12a7.75 7.75 0 0 1 14.2-4.3"/><path d="M18.75 3.75v4h-4M5.25 20.25v-4h4"/>',
  'map-pin':
    '<path d="M12 21s-6.75-5.6-6.75-11a6.75 6.75 0 0 1 13.5 0c0 5.4-6.75 11-6.75 11Z"/><circle cx="12" cy="10" r="2.25"/>',
  gamepad:
    '<path d="M7.5 8.25h9a4.5 4.5 0 0 1 4.4 5.45l-.6 2.9a2.5 2.5 0 0 1-4.35 1.15L14.4 15.75H9.6l-1.55 2a2.5 2.5 0 0 1-4.35-1.15l-.6-2.9A4.5 4.5 0 0 1 7.5 8.25Z"/><path d="M8 10.75v3M6.5 12.25h3"/><circle cx="15.5" cy="11.5" r=".6"/><circle cx="17.25" cy="13.25" r=".6"/>',
  headphones:
    '<path d="M4.25 15.5V13a7.75 7.75 0 0 1 15.5 0v2.5"/><rect x="3.25" y="14" width="4" height="6.25" rx="1.5"/><rect x="16.75" y="14" width="4" height="6.25" rx="1.5"/>',
  browser:
    '<rect x="3.25" y="4.75" width="17.5" height="14.5" rx="2"/><path d="M3.25 9h17.5M7.5 13h5M7.5 15.75h8"/><circle cx="6.25" cy="6.9" r=".55"/><circle cx="8.5" cy="6.9" r=".55"/>',
  plane:
    '<path d="M12 2.75c.83 0 1.5.67 1.5 1.5v5.25l7 4.25v2l-7-2v4.25l2 1.5v1.75L12 20.5l-3.5.75v-1.75l2-1.5v-4.25l-7 2v-2l7-4.25V4.25c0-.83.67-1.5 1.5-1.5Z"/>',
  gear: '<circle cx="12" cy="12" r="2.75"/><circle cx="12" cy="12" r="6.25"/><path d="M12 2.75v3M12 18.25v3M2.75 12h3M18.25 12h3M5.46 5.46l2.12 2.12M16.42 16.42l2.12 2.12M5.46 18.54l2.12-2.12M16.42 7.58l2.12-2.12"/>',
  users:
    '<circle cx="9" cy="8.5" r="3.25"/><path d="M3.25 19.25a5.75 5.75 0 0 1 11.5 0M15.5 5.6a3.25 3.25 0 0 1 0 5.8M17.5 14.2a5.75 5.75 0 0 1 3.25 5.05"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  waveform: '<path d="M3 12h1.5M6.5 9v6M9.5 5.5v13M12.5 8v8M15.5 4v16M18.5 9.5v5M21 12h-.5"/>',
} as const;

export type IconName = keyof typeof PATHS;
export const ICON_NAMES = Object.keys(PATHS) as IconName[];

export function icon(name: IconName): SafeHtml {
  return raw(
    `<svg class="icon icon-${name}" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${PATHS[name]}</svg>`,
  );
}
