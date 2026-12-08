import type { Content, Lang } from '../content/types.ts';

export type Say = (key: string) => string;

/** A lookup for one language's interface text that fails loudly on a missing key. */
export function translator(content: Content, lang: Lang): Say {
  return (key) => {
    const value = content.strings[lang][key];
    if (value === undefined) throw new Error(`missing string "${key}" for ${lang}`);
    return value;
  };
}
