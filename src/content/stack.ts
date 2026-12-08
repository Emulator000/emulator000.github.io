import type { Strand } from './types.ts';

/** The years the timeline covers: from the first programs to today. */
export const STACK_FROM = 2005;
export const STACK_TO = 2026;

/**
 * What I wrote with, and when it was part of the work. Taken from the story and the roles:
 * a year here is a year the story or a role names.
 */
export const STACK: Strand[] = [
  { name: 'C++', spans: [[2005, 2014], [2020, 2020]] },
  { name: 'C', spans: [[2009, 2014], [2023, 2023]] },
  { name: { en: 'HTML and JavaScript', it: 'HTML e JavaScript' }, spans: [[2005, null]] },
  { name: 'PHP', spans: [[2010, 2021]] },
  { name: 'Java', spans: [[2010, 2015], [2023, 2026]] },
  { name: 'Android', spans: [[2010, 2015], [2026, null]] },
  { name: { en: 'Magento and WordPress', it: 'Magento e WordPress' }, spans: [[2010, 2017]] },
  { name: 'Symfony', spans: [[2010, 2015], [2017, 2021]] },
  { name: 'Rust', spans: [[2017, null]] },
  { name: { en: 'Elixir and Elm', it: 'Elixir ed Elm' }, spans: [[2021, 2023]] },
  { name: 'eBPF', spans: [[2023, 2023]] },
  { name: { en: 'Python, Node.js and React', it: 'Python, Node.js e React' }, spans: [[2023, 2026]] },
  { name: { en: 'Kubernetes and the cloud', it: 'Kubernetes e il cloud' }, spans: [[2023, null]] },
  { name: { en: 'TypeScript and WebGPU', it: 'TypeScript e WebGPU' }, spans: [[2026, null]] },
  { name: { en: 'Machine learning and AI', it: 'Machine learning e AI' }, spans: [[2022, null]] },
  { name: 'FL Studio', spans: [[2007, 2009], [2025, null]] },
];
