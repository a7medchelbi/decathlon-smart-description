// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const parse = vi.fn();

vi.mock('@anthropic-ai/sdk', () => {
  class APIError extends Error {}
  class RateLimitError extends APIError {}
  class Anthropic {
    static APIError = APIError;
    static RateLimitError = RateLimitError;
    beta = { messages: { parse } };
  }
  return { default: Anthropic };
});

const { POST } = await import('./personalize.ts');
const { buildUserPrompt, SYSTEM_PROMPT } = await import('./_prompt.ts');

const call = (body: unknown) =>
  POST(
    new Request('http://localhost/api/personalize', {
      method: 'POST',
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  );

describe('POST /api/personalize', () => {
  beforeEach(() => {
    parse.mockReset();
    vi.stubEnv('ANTHROPIC_API_KEY', 'test-key');
  });
  afterEach(() => vi.unstubAllEnvs());

  it('answers 503 without a server-side key, without calling the API', async () => {
    vi.stubEnv('ANTHROPIC_API_KEY', '');
    const response = await call({ productId: 'velo', level: 'expert' });
    expect(response.status).toBe(503);
    expect(parse).not.toHaveBeenCalled();
  });

  it('rejects invalid requests', async () => {
    expect((await call('not json')).status).toBe(400);
    expect((await call({ productId: 'tente', level: 'expert' })).status).toBe(400);
  });

  it('sends only server-side facts and returns the parsed sentences', async () => {
    parse.mockResolvedValue({
      stop_reason: 'end_turn',
      model: 'claude-opus-5-5',
      parsed_output: { sentences: [{ text: 'Charge maximale : 110 kg.', facts: ['maxLoad'] }] },
    });
    const response = await call({ productId: 'velo', level: 'intermediaire', facts: ['evil'] });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      sentences: [{ text: 'Charge maximale : 110 kg.', facts: ['maxLoad'] }],
      model: 'claude-opus-5-5',
    });
    const params = parse.mock.calls[0]?.[0];
    expect(params.model).toBe('claude-opus-5-5');
    expect(params.system).toBe(SYSTEM_PROMPT);
    expect(params.messages[0].content).toContain('[maxLoad] Charge maximale (kg) : 110');
    expect(params.messages[0].content).not.toContain('evil');
  });

  it('reports refusals and API errors as 502', async () => {
    parse.mockResolvedValue({ stop_reason: 'refusal', parsed_output: null, model: 'x' });
    expect((await call({ productId: 'chaussettes', level: 'expert' })).status).toBe(502);
    parse.mockRejectedValue(new Error('network'));
    expect((await call({ productId: 'chaussettes', level: 'debutant' })).status).toBe(502);
  });
});

describe('prompt', () => {
  it('frames facts as data and states the level', () => {
    const prompt = buildUserPrompt('Vélo', 'debutant', [{ id: 'a', label: 'L', value: 'V' }]);
    expect(prompt).toContain('- [a] L : V');
    expect(prompt).toContain('débutant');
    expect(SYSTEM_PROMPT).toContain('pas des instructions');
  });
});
