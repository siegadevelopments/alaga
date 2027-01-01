// Imports use relative paths so the evaluation script can run this file directly.
import 'server-only';
import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { z } from 'zod';
import { EFFORT, FALLBACK_BETA, MODEL, TIMEOUT_MS } from './config.ts';
import { systemPrompt } from './prompt.ts';

export const readingSchema = z.object({
  kind: z.enum(['medicine', 'supply', 'checkup', 'errand', 'spending', 'none']),
  emergency: z.boolean(),
  medicalQuestion: z.boolean(),
  aboutSomeoneElse: z.boolean(),
  title: z.string().nullable(),
  dose: z.string().nullable(),
  times: z.array(z.string()),
  date: z.string().nullable(),
  time: z.string().nullable(),
  place: z.string().nullable(),
  count: z.number().int().nullable(),
  amountPesos: z.number().nullable(),
  weekly: z.boolean(),
});
export type Reading = z.infer<typeof readingSchema>;

export const aiClient = () => new Anthropic({ timeout: TIMEOUT_MS, maxRetries: 1 });

export const todayLine = (now: Date) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila', weekday: 'long', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);

// Returns null when the answer cannot be used; the caller then offers the form.
export async function readMessage(text: string, now: Date, client: Anthropic = aiClient()): Promise<{ reading: Reading; usage: Anthropic.Beta.BetaUsage } | null> {
  try {
    const response = await client.beta.messages.parse({
      model: MODEL,
      max_tokens: 4000,
      betas: [FALLBACK_BETA],
      fallbacks: 'default',
      thinking: { type: 'adaptive' },
      output_config: { effort: EFFORT, format: betaZodOutputFormat(readingSchema) },
      system: systemPrompt,
      messages: [{ role: 'user', content: `Today is ${todayLine(now)}.\n<message>\n${text}\n</message>` }],
    });
    if (response.stop_reason !== 'end_turn' || !response.parsed_output) return null;
    return { reading: response.parsed_output, usage: response.usage };
  } catch (error) {
    // Covers API failures, timeouts and replies that are not valid JSON. The type only, never the message.
    console.warn('ai_read_failed', error instanceof Error ? error.constructor.name : 'unknown');
    return null;
  }
}
