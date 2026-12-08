import type { EraId, Lang } from '../content/types.ts';

export type Effect =
  | { kind: 'scroll'; to: string }
  | { kind: 'theme'; to: 'light' | 'dark' }
  | { kind: 'lang'; to: Lang }
  | { kind: 'open'; url: string }
  | { kind: 'play' }
  | { kind: 'clear' }
  | { kind: 'go'; url: string };

export interface ShellData {
  lang: Lang;
  /** On the 404 page: the shell opens with the error, and commands lead to the home page. */
  lost?: boolean;
  projects: { slug: string; name: string; url: string }[];
  eras: EraId[];
}

export interface Shell {
  readonly lines: string[];
  readonly input: string;
  readonly prompt: string;
  /** One key from the keyboard. Returns what the page should do. */
  key(key: string): Effect[];
  run(line: string): { output: string[]; effects: Effect[] };
}

export const COMMANDS = [
  'help',
  'whoami',
  'ls',
  'story',
  'projects',
  'open',
  'writing',
  'theme',
  'lang',
  'play',
  'date',
  'uptime',
  'clear',
  'cd',
] as const;

/** Where `cd` and `home` lead, in each language. */
const PAGES = {
  en: { home: '/', projects: '/projects/', writing: '/writing/' },
  it: { home: '/it/', projects: '/it/progetti/', writing: '/it/scritti/' },
} as const;

/** The home page for a language, where a section the page lacks can be found. */
export function homeOf(lang: Lang): string {
  return PAGES[lang].home;
}

const TEXT = {
  en: {
    noPage: 'no such page',
    help: [
      'cd /, cd writing  go to a page',
      'help              this list',
      'whoami            who is at this desk',
      'story <year>      go to that year',
      'projects          what I work on',
      'open <project>    open a project’s site',
      'writing           articles and notes',
      'theme light|dark  change the light',
      'lang en|it        read in Italian',
      'play              a few notes on the synth',
      'clear             clean the screen',
    ],
    whoami: ['Dario. Software engineer since 2005, lead engineer at Numen.'],
    story: 'Years:',
    open: 'Open what? Try one of:',
    projects: 'Projects:',
    writing: 'Going to the writing.',
    theme: 'Usage: theme light|dark',
    lang: 'Usage: lang en|it',
    play: 'Playing.',
    uptime: (years: number) => `up ${years} years, since the summer of 2005`,
    sudo: ['Nice try.'],
    exit: ['There is no exit. Scroll down.'],
    me: ['That’s me.'],
  },
  it: {
    noPage: 'pagina inesistente',
    help: [
      'cd /, cd scritti  vai a una pagina',
      'help              questa lista',
      'whoami            chi c’è a questa scrivania',
      'story <anno>      vai a quell’anno',
      'projects          a cosa lavoro',
      'open <progetto>   apri il sito di un progetto',
      'writing           articoli e note',
      'theme light|dark  cambia la luce',
      'lang en|it        leggi in inglese',
      'play              qualche nota sul synth',
      'clear             pulisci lo schermo',
    ],
    whoami: ['Dario. Scrivo software dal 2005, lead engineer in Numen.'],
    story: 'Anni:',
    open: 'Aprire cosa? Prova con:',
    projects: 'Progetti:',
    writing: 'Vado agli scritti.',
    theme: 'Uso: theme light|dark',
    lang: 'Uso: lang en|it',
    play: 'Suono.',
    uptime: (years: number) => `acceso da ${years} anni, dall’estate del 2005`,
    sudo: ['Bel tentativo.'],
    exit: ['Non c’è uscita. Scorri in giù.'],
    me: ['Sono io.'],
  },
} as const;

const PROMPTS: Record<EraId, string> = {
  '2005': 'C:\\>',
  '2007': 'C:\\>',
  '2010': 'dario@modena:~$',
  '2015': 'dario@dublin:~$',
  '2017': 'dario@milan ~ %',
  '2023': 'dario@milan ~ %',
  '2025': 'dario@milan ~ %',
  '2026': 'dario@milan ~ %',
};

export function eraForYear(year: number): EraId {
  if (year < 2007) return '2005';
  if (year < 2010) return '2007';
  if (year < 2015) return '2010';
  if (year < 2017) return '2015';
  if (year < 2023) return '2017';
  if (year < 2025) return '2023';
  if (year < 2026) return '2025';
  return '2026';
}

const squash = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

export function createShell(
  data: ShellData,
  era: EraId,
  now: () => Date = () => new Date(),
  intro: readonly string[] = [],
): Shell {
  const t = TEXT[data.lang];
  const lines: string[] = [...intro];
  let input = '';
  const prompt = PROMPTS[era];

  function run(line: string): { output: string[]; effects: Effect[] } {
    const [rawCommand = '', ...rest] = line.trim().split(/\s+/);
    const command = rawCommand.toLowerCase();
    const arg = rest.join(' ');
    let output: string[] = [];
    let effects: Effect[] = [];
    switch (command) {
      case '':
        break;
      case 'help':
        output = [...t.help];
        break;
      case 'whoami':
        output = [...t.whoami];
        break;
      case 'ls':
        output = ['story/  projects/  writing/'];
        break;
      case 'story': {
        const year = Number.parseInt(arg, 10);
        if (Number.isFinite(year)) effects = [{ kind: 'scroll', to: `#y${eraForYear(year)}` }];
        else output = [`${t.story} ${data.eras.join(' ')}`];
        break;
      }
      case 'projects':
        output = [`${t.projects} ${data.projects.map((p) => p.slug).join(' ')}`];
        effects = [{ kind: 'scroll', to: '#projects' }];
        break;
      case 'open': {
        const wanted = squash(arg);
        const found = wanted
          ? data.projects.find((p) => squash(p.slug) === wanted || squash(p.name) === wanted)
          : undefined;
        if (found) effects = [{ kind: 'open', url: found.url }];
        else output = [`${t.open} ${data.projects.map((p) => p.slug).join(' ')}`];
        break;
      }
      case 'writing':
        output = [t.writing];
        effects = [{ kind: 'scroll', to: '#writing' }];
        break;
      case 'theme':
        if (arg === 'light' || arg === 'dark') effects = [{ kind: 'theme', to: arg }];
        else output = [t.theme];
        break;
      case 'lang':
        if (arg === 'en' || arg === 'it') effects = [{ kind: 'lang', to: arg }];
        else output = [t.lang];
        break;
      case 'play':
        output = [t.play];
        effects = [{ kind: 'play' }];
        break;
      case 'date':
        output = [now().toString()];
        break;
      case 'uptime': {
        const years = Math.floor((now().getTime() - Date.UTC(2005, 6, 1)) / (365.25 * 86_400_000));
        output = [t.uptime(years)];
        break;
      }
      case 'clear':
        effects = [{ kind: 'clear' }];
        break;
      case 'home':
      case 'cd': {
        const pages = PAGES[data.lang];
        const where = squash(command === 'home' ? '' : arg);
        const url =
          where === '' || where === '~'
            ? pages.home
            : where === 'projects' || where === 'progetti'
              ? pages.projects
              : where === 'writing' || where === 'scritti'
                ? pages.writing
                : null;
        if (url) effects = [{ kind: 'go', url }];
        else output = [`cd: ${arg}: ${t.noPage}`];
        break;
      }
      case 'sudo':
        output = [...t.sudo];
        break;
      case 'exit':
        output = [...t.exit];
        break;
      case 'emulator':
        output = [...t.me];
        break;
      default:
        output = [era === '2005' ? 'Bad command or file name' : `command not found: ${rawCommand}`];
    }
    return { output, effects };
  }

  return {
    get lines() {
      return lines;
    },
    get input() {
      return input;
    },
    prompt,
    run(line) {
      const result = run(line);
      if (result.effects.some((e) => e.kind === 'clear')) lines.length = 0;
      else lines.push(`${prompt} ${line}`, ...result.output);
      return result;
    },
    key(key) {
      if (key === 'Enter') {
        const line = input;
        input = '';
        return this.run(line).effects;
      }
      if (key === 'Backspace') input = input.slice(0, -1);
      else if (key.length === 1 && input.length < 60) input += key;
      return [];
    },
  };
}
