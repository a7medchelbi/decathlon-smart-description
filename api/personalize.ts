import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { z } from 'zod';
import { FACT_SHEETS } from './_fact-sheets.js';
import { buildUserPrompt, SYSTEM_PROMPT, type Level } from './_prompt.js';

/**
 * POST /api/personalize { productId, level } → { sentences, model }.
 * The key stays server-side (ANTHROPIC_API_KEY). The client re-validates the
 * answer against its own fact sheet and falls back to the reviewed text.
 */

const requestSchema = z.object({
  productId: z.enum(['chaussettes', 'velo']),
  level: z.enum(['debutant', 'intermediaire', 'expert']),
});

const outputSchema = z.object({
  sentences: z
    .array(z.object({ text: z.string(), facts: z.array(z.string()) }))
    .min(1)
    .max(8),
});

type Output = z.infer<typeof outputSchema> & { model: string };

/** Per-instance cache: the facts are static, so one answer per product and level is enough. */
const cache = new Map<string, Output>();

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

export async function POST(request: Request): Promise<Response> {
  if (!process.env.ANTHROPIC_API_KEY) return json({ error: 'ai-unavailable' }, 503);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'bad-request' }, 400);
  }
  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) return json({ error: 'bad-request' }, 400);
  const { productId, level } = parsed.data;

  const key = `${productId}:${level}`;
  const cached = cache.get(key);
  if (cached) return json(cached);

  const sheet = FACT_SHEETS[productId];
  try {
    const client = new Anthropic({ timeout: 25_000, maxRetries: 1 });
    const message = await client.beta.messages.parse({
      model: 'claude-opus-5-5',
      max_tokens: 4000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'low', format: betaZodOutputFormat(outputSchema) },
      system: SYSTEM_PROMPT,
      messages: [
        { role: 'user', content: buildUserPrompt(sheet.name, level as Level, sheet.facts) },
      ],
    });
    if (message.stop_reason === 'refusal' || !message.parsed_output) {
      return json({ error: 'ai-no-answer' }, 502);
    }
    const output: Output = { ...message.parsed_output, model: message.model };
    cache.set(key, output);
    return json(output);
  } catch (error) {
    if (error instanceof Anthropic.RateLimitError) return json({ error: 'ai-rate-limited' }, 429);
    if (error instanceof Anthropic.APIError) return json({ error: 'ai-error' }, 502);
    return json({ error: 'ai-unreachable' }, 502);
  }
}
