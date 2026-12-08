import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { z } from 'zod';
import type { ActivityItem } from './activity.ts';
import type { LinkedInPost } from './linkedin.ts';
import type { Draft } from './main.ts';

/** Haiku is plenty for a short note, and cheap enough to run every day. */
export const MODEL = 'claude-haiku-5-5';

const Entry = z.object({ title: z.string(), description: z.string(), body: z.string() });
const DraftSchema = z.object({ slug: z.string(), en: Entry, it: Entry });

const SYSTEM = `You draft short notes for Dario Cancelliere's personal site, in his own voice.
He reviews every draft before it is published, so write the best version you can, never a placeholder.

How he writes:
- First person, plain and specific. Short sentences. Real names, real numbers, real dates.
- Direct and a little informal, openly happy about technical details, never selling.
- Never: passionate, crafting, journey, cutting-edge, solutions, game-changer, thrilled, excited to announce.
- No marketing tone, no emoji, no hashtags, no exclamation marks.

What to produce:
- One note of 60 to 160 words about the item, in English, and the same note written natively in Italian (not translated word by word).
- A title under 70 characters and a one-sentence description, for each language.
- A slug: lowercase words joined by hyphens, under 50 characters, describing the note.
- Only say what the item says. Do not invent numbers, dates, users or reactions.
- Do not mention music, aliases, companies he founded, funding, clients, or anything not in the item.`;

export async function draftEntry(
  item: ActivityItem | LinkedInPost,
  voice: string[],
  client: Anthropic = new Anthropic(),
): Promise<Draft> {
  const source =
    'kind' in item
      ? `A ${item.kind === 'repo' ? 'new public repository' : 'new release'} on GitHub.\nName: ${item.title}\nRepository: ${item.repo}\nLink: ${item.url}\nDate: ${item.date}\nText:\n${item.body}`
      : `A post he published on LinkedIn on ${item.date}.\nLink: ${item.url}\nText:\n${item.text}`;
  const response = await client.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    system: SYSTEM,
    messages: [
      {
        role: 'user',
        content: `Some of his own writing, for the voice:\n\n${voice.join('\n\n---\n\n')}\n\nThe item to write about:\n\n${source}`,
      },
    ],
    output_config: { format: zodOutputFormat(DraftSchema) },
  });
  if (response.stop_reason === 'refusal') throw new Error('the model declined to draft this item');
  if (!response.parsed_output)
    throw new Error(`no draft came back (stop reason: ${response.stop_reason})`);
  return response.parsed_output;
}
