import type { Role } from './types.ts';

/** Newest first. The current role is featured. */
export const roles: Role[] = [
  {
    company: 'Numen',
    url: 'https://numen.it',
    logo: '/images/work/numen.png',
    from: '2026-06',
    featured: true,
    title: { en: 'Lead engineer', it: 'Lead engineer' },
    place: { en: 'Milan', it: 'Milano' },
    summary: {
      en: 'I work on invoicing software for freelancers on Italy’s flat-rate tax scheme.',
      it: 'Lavoro al software di fatturazione elettronica per chi è in regime forfettario.',
    },
  },
  {
    company: 'DHL',
    logo: '/images/work/dhl.svg',
    from: '2023-11',
    to: '2026-05',
    title: { en: 'Senior, then lead software engineer', it: 'Senior, poi lead software engineer' },
    place: { en: 'remote, with trips to Bonn', it: 'da remoto, con qualche viaggio a Bonn' },
    summary: {
      en: 'I reviewed code, talked through design decisions with the team and helped the other engineers. We had services in Rust, Python, Node.js and Java, React front ends, and Kubernetes on Azure and Google Cloud.',
      it: 'Rivedevo il codice, discutevo le scelte di architettura con il team e davo una mano agli altri sviluppatori. Avevamo servizi in Rust, Python, Node.js e Java, front end in React e Kubernetes su Azure e Google Cloud.',
    },
  },
  {
    company: 'Exein',
    logo: '/images/work/exein.png',
    from: '2023-03',
    to: '2023-10',
    unicorn: true,
    title: { en: 'Senior software engineer', it: 'Senior software engineer' },
    place: { en: 'Rome', it: 'Roma' },
    summary: {
      en: 'Rust and C: eBPF programs in the Linux kernel, and gRPC services with mTLS.',
      it: 'Rust e C: codice eBPF nel kernel Linux e servizi gRPC con mTLS.',
    },
  },
  {
    company: 'Prima',
    logo: '/images/work/prima.png',
    from: '2021-01',
    to: '2023-02',
    unicorn: true,
    title: { en: 'Software engineer', it: 'Software engineer' },
    place: { en: 'Milan', it: 'Milano' },
    summary: {
      en: 'I wrote services in Rust and Elixir and front ends in Elm; we used GraphQL and event sourcing.',
      it: 'Scrivevo servizi in Rust ed Elixir e front end in Elm; usavamo GraphQL ed event sourcing.',
    },
  },
  {
    company: 'Facile.it',
    logo: '/images/work/facile.png',
    from: '2017-04',
    to: '2021-01',
    unicorn: true,
    title: { en: 'Software engineer', it: 'Software engineer' },
    place: { en: 'Milan', it: 'Milano' },
    summary: {
      en: 'PHP services with Symfony on the loans team, then our first Rust microservices.',
      it: 'Servizi PHP con Symfony nel team prestiti, poi i nostri primi microservizi in Rust.',
    },
  },
  {
    company: { en: 'Web agencies in Dublin', it: 'Agenzie web a Dublino' },
    from: '2015-09',
    to: '2017-03',
    title: { en: 'Web developer', it: 'Sviluppatore web' },
    place: { en: 'Dublin', it: 'Dublino' },
    summary: {
      en: 'Front end and back end on Magento stores and WordPress sites.',
      it: 'Front end e back end di negozi Magento e siti WordPress.',
    },
  },
  {
    company: { en: 'Web agencies in Emilia and Lombardy', it: 'Agenzie web in Emilia e Lombardia' },
    from: '2010-08',
    to: '2015-09',
    title: { en: 'Web and Android developer', it: 'Sviluppatore web e Android' },
    place: { en: 'Emilia and Lombardy', it: 'Emilia e Lombardia' },
    summary: {
      en: 'PHP sites with Symfony and Magento, a CMS I wrote myself, and Android apps in plain Java. I also looked after the Linux servers the sites ran on.',
      it: 'Siti in PHP con Symfony e Magento, un CMS scritto da me e app Android in Java puro. Mi occupavo anche dei server Linux su cui giravano i siti.',
    },
  },
];
