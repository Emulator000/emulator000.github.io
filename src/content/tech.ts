import type { IconName } from '../build/icons.ts';
import type { Localized } from './types.ts';

/**
 * What I work with, and what I did with each. `logo` is a Simple Icons export name; `mark` is a
 * short monogram for the few with no free mark; `icon` is one of the site's own icons.
 */
export interface Tech {
  slug: string;
  name: string | Localized;
  logo?: string;
  mark?: string;
  icon?: IconName;
  note: Localized;
}

export interface TechGroup {
  title: Localized;
  items: Tech[];
}

export const TECH: TechGroup[] = [
  {
    title: { en: 'Languages', it: 'Linguaggi' },
    items: [
      {
        slug: 'rust',
        name: 'Rust',
        logo: 'siRust',
        note: {
          en: 'My main language since 2017. I wrote services in it at Facile.it and Prima, and I use it for Turnframe, Car Droid and the libraries I’ve published.',
          it: 'Il linguaggio che uso di più dal 2017. Ci ho scritto servizi in Facile.it e Prima, e lo uso per Turnframe, Car Droid e le librerie che ho pubblicato.',
        },
      },
      {
        slug: 'typescript',
        name: 'TypeScript',
        logo: 'siTypescript',
        note: {
          en: 'DriftEngine is written in strict TypeScript, and so are DriftEdit and Drift Cut.',
          it: 'DriftEngine è scritto in TypeScript con la modalità strict, come DriftEdit e Drift Cut.',
        },
      },
      {
        slug: 'javascript',
        name: 'JavaScript',
        logo: 'siJavascript',
        note: {
          en: 'I used it on my first websites in 2005, and years later for Node.js services at DHL.',
          it: 'L’ho usato per i miei primi siti nel 2005, e anni dopo per i servizi Node.js in DHL.',
        },
      },
      {
        slug: 'php',
        name: 'PHP',
        logo: 'siPhp',
        note: {
          en: 'From 2010 to 2021. At the agencies I built sites, my own CMS, Magento stores and WordPress plugins; at Facile.it, Symfony services for the loans team.',
          it: 'Dal 2010 al 2021. In agenzia facevo siti, il mio CMS, negozi Magento e plugin WordPress; in Facile.it, servizi Symfony per il team prestiti.',
        },
      },
      {
        slug: 'cpp',
        name: 'C++',
        logo: 'siCplusplus',
        note: {
          en: 'I wrote my first programs in it in 2005, then WinRefine and part of CWD.',
          it: 'Ci ho scritto il mio primo software nel 2005, poi WinRefine e una parte di CWD.',
        },
      },
      {
        slug: 'c',
        name: 'C',
        logo: 'siC',
        note: {
          en: 'eBPF programs inside the Linux kernel at Exein.',
          it: 'In Exein scrivevo codice eBPF che gira nel kernel Linux.',
        },
      },
      {
        slug: 'python',
        name: 'Python',
        logo: 'siPython',
        note: { en: 'I wrote services in Python at DHL.', it: 'In DHL scrivevo servizi in Python.' },
      },
      {
        slug: 'elixir',
        name: 'Elixir',
        logo: 'siElixir',
        note: {
          en: 'Services at Prima, with event sourcing and CQRS.',
          it: 'Servizi in Prima, con event sourcing e CQRS.',
        },
      },
      {
        slug: 'elm',
        name: 'Elm',
        logo: 'siElm',
        note: { en: 'Front ends at Prima.', it: 'Front end in Prima.' },
      },
      {
        slug: 'java',
        name: 'Java',
        logo: 'siOpenjdk',
        note: {
          en: 'I wrote Android apps in Java from 2010 to 2015, and used it again at DHL for services.',
          it: 'Dal 2010 al 2015 scrivevo app Android in Java. In DHL l’ho ripreso per i servizi backend.',
        },
      },
    ],
  },
  {
    title: { en: 'AI', it: 'AI' },
    items: [
      {
        slug: 'ml',
        name: 'Machine learning',
        icon: 'cpu',
        note: {
          en: 'In 2022 and 2023 I trained models on my own machine.',
          it: 'Nel 2022 e nel 2023 addestravo i modelli sul mio computer.',
        },
      },
      {
        slug: 'llm',
        name: { en: 'LLMs in production', it: 'LLM in produzione' },
        icon: 'agent',
        note: {
          en: 'AI Chat was in production by mid-2023. Today I use LLMs in Numen, FruitAgent and Turnframe.',
          it: 'A metà 2023 avevo già AI Chat in produzione. Oggi uso gli LLM in Numen, FruitAgent e Turnframe.',
        },
      },
      {
        slug: 'on-device',
        name: { en: 'On-device AI', it: 'AI sul dispositivo' },
        icon: 'layers',
        note: {
          en: 'DriftEdit runs its models in the browser. They split the audio into stems, clean up voices and write captions in 99 languages.',
          it: 'In DriftEdit i modelli girano nel browser: separano le tracce audio, ripuliscono le voci e scrivono sottotitoli in 99 lingue.',
        },
      },
      {
        slug: 'agents',
        name: { en: 'Coding agents', it: 'Agenti per il codice' },
        logo: 'siClaude',
        note: {
          en: 'I use Claude Code and Codex every day.',
          it: 'Uso Claude Code e Codex tutti i giorni.',
        },
      },
    ],
  },
  {
    title: { en: 'Web and apps', it: 'Web e app' },
    items: [
      {
        slug: 'html',
        name: { en: 'HTML and CSS', it: 'HTML e CSS' },
        logo: 'siHtml5',
        note: {
          en: 'My own sites from 2005. From 2010 I turned agency designs into HTML.',
          it: 'I miei siti dal 2005. Dal 2010 trasformavo in HTML le grafiche delle agenzie.',
        },
      },
      {
        slug: 'webgpu',
        name: 'WebGPU',
        logo: 'siWebgpu',
        note: {
          en: 'DriftEngine renders with WebGPU and falls back to WebGL2.',
          it: 'DriftEngine usa WebGPU per il rendering, e WebGL2 dove WebGPU non c’è.',
        },
      },
      {
        slug: 'react',
        name: 'React',
        logo: 'siReact',
        note: { en: 'Front ends at DHL.', it: 'Front end in DHL.' },
      },
      {
        slug: 'node',
        name: 'Node.js',
        logo: 'siNodedotjs',
        note: {
          en: 'I also used Node.js for backend services at DHL.',
          it: 'Per i servizi backend in DHL usavo anche Node.js.',
        },
      },
      {
        slug: 'android',
        name: 'Android',
        logo: 'siAndroid',
        note: {
          en: 'I wrote Android apps in Java from 2010 to 2015. Today it’s Car Droid.',
          it: 'Dal 2010 al 2015 scrivevo app Android in Java. Oggi lavoro a Car Droid.',
        },
      },
      {
        slug: 'graphql',
        name: 'GraphQL',
        logo: 'siGraphql',
        note: { en: 'APIs at Prima.', it: 'API in Prima.' },
      },
      {
        slug: 'symfony',
        name: 'Symfony',
        logo: 'siSymfony',
        note: {
          en: 'PHP services at agencies and at Facile.it.',
          it: 'Servizi PHP nelle agenzie e in Facile.it.',
        },
      },
      {
        slug: 'magento',
        name: 'Magento',
        mark: 'Mg',
        note: {
          en: 'Large stores in Modena and Dublin. For one of them I had to import more than 300,000 products.',
          it: 'Grandi negozi online a Modena e a Dublino. Per uno ho dovuto importare oltre 300.000 prodotti.',
        },
      },
      {
        slug: 'wordpress',
        name: 'WordPress',
        logo: 'siWordpress',
        note: {
          en: 'Sites and plugins for agency clients.',
          it: 'Siti e plugin per i clienti delle agenzie.',
        },
      },
      {
        slug: 'prestashop',
        name: 'PrestaShop',
        logo: 'siPrestashop',
        note: {
          en: 'Online stores at agencies around Modena.',
          it: 'Negozi online per agenzie della zona di Modena.',
        },
      },
    ],
  },
  {
    title: { en: 'Systems and infrastructure', it: 'Sistemi e infrastruttura' },
    items: [
      {
        slug: 'linux',
        name: 'Linux',
        logo: 'siLinux',
        note: {
          en: 'I looked after the servers my first clients’ sites ran on. At Exein I wrote eBPF programs for the kernel.',
          it: 'Mi occupavo dei server su cui giravano i siti dei primi clienti. In Exein scrivevo codice eBPF per il kernel.',
        },
      },
      {
        slug: 'kubernetes',
        name: 'Kubernetes',
        logo: 'siKubernetes',
        note: {
          en: 'At DHL our services ran on Kubernetes, on Azure and Google Cloud.',
          it: 'In DHL i servizi giravano su Kubernetes, su Azure e Google Cloud.',
        },
      },
      {
        slug: 'gcloud',
        name: 'Google Cloud',
        logo: 'siGooglecloud',
        note: { en: 'At DHL we ran Kubernetes on Google Cloud.', it: 'In DHL usavamo Kubernetes su Google Cloud.' },
      },
      {
        slug: 'azure',
        name: 'Azure',
        mark: 'Az',
        note: { en: 'We also ran Kubernetes clusters on Azure at DHL.', it: 'In DHL avevamo cluster Kubernetes anche su Azure.' },
      },
      {
        slug: 'argo',
        name: 'Argo CD',
        logo: 'siArgo',
        note: { en: 'Deploys to Kubernetes at DHL.', it: 'I deploy su Kubernetes in DHL.' },
      },
      {
        slug: 'grpc',
        name: 'gRPC',
        mark: 'gRPC',
        note: { en: 'Services with mTLS at Exein.', it: 'Servizi con mTLS in Exein.' },
      },
      {
        slug: 'rabbitmq',
        name: 'RabbitMQ',
        logo: 'siRabbitmq',
        note: {
          en: 'Message consumers at Facile.it, including one I wrote in Rust.',
          it: 'In Facile.it lavoravo sui consumer di messaggi. Uno l’ho scritto in Rust.',
        },
      },
      {
        slug: 'mysql',
        name: 'MySQL',
        logo: 'siMysql',
        note: {
          en: 'I’ve used it for PHP sites and stores since 2010.',
          it: 'La uso dal 2010 per siti e negozi online in PHP.',
        },
      },
      {
        slug: 'actions',
        name: 'GitHub Actions',
        logo: 'siGithubactions',
        note: { en: 'CI for my own projects.', it: 'La CI dei miei progetti.' },
      },
    ],
  },
  {
    title: { en: 'Music and audio', it: 'Musica e audio' },
    items: [
      {
        slug: 'vst',
        name: { en: 'Audio plugins', it: 'Plugin audio' },
        mark: 'VST',
        note: {
          en: 'I wrote two VST3 plugins for Windows and macOS: a clipper, and one that puts EQ, compression, saturation and clipping in one chain.',
          it: 'Ho scritto due plugin VST3 per Windows e macOS: un clipper, e uno che mette EQ, compressione, saturazione e clipping nella stessa catena.',
        },
      },
      {
        slug: 'fl',
        name: 'FL Studio',
        mark: 'FL',
        note: {
          en: 'My DAW. I used FL Studio 6 to 8 as DJ Emulator from 2007, and FL Studio 2025 for my music now. I also built FruitAgent to make tracks in it.',
          it: 'La mia DAW. Come DJ Emulator, dal 2007, usavo FL Studio dalla 6 alla 8; oggi uso FL Studio 2025. Ho scritto anche FruitAgent, per creare brani direttamente in FL Studio.',
        },
      },
    ],
  },
];
