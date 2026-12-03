import { describe, expect, it, vi } from 'vitest';
import { loadBike } from '../../test/fixtures.ts';
import { requestLiveDescription } from './live.ts';

const bike = loadBike();
const reply = (status: number, body: unknown) =>
  vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status }));

describe('live description client', () => {
  it('accepts a valid answer and resolves its citations', async () => {
    const fetchMock = reply(200, {
      sentences: [{ text: 'Charge maximale de 110 kg.', facts: ['maxLoad'] }],
      model: 'claude-opus-5-5',
    });
    const result = await requestLiveDescription(bike, 'expert', fetchMock);
    expect(result.status).toBe('ok');
    if (result.status === 'ok') {
      expect(result.description.origin).toBe('live');
      expect(result.description.sentences[0]?.facts[0]?.value).toBe('110');
    }
    expect(JSON.parse(fetchMock.mock.calls[0]?.[1].body)).toEqual({
      productId: 'velo',
      level: 'expert',
    });
  });

  it('rejects a hallucinated number', async () => {
    const result = await requestLiveDescription(
      bike,
      'expert',
      reply(200, { sentences: [{ text: 'Il pèse 8 kg.', facts: ['benefit.3'] }] }),
    );
    expect(result.status).toBe('rejected');
  });

  it('falls back when the service is missing or unreachable', async () => {
    expect((await requestLiveDescription(bike, 'expert', reply(503, {}))).status).toBe(
      'unavailable',
    );
    const offline = vi.fn().mockRejectedValue(new TypeError('offline'));
    expect((await requestLiveDescription(bike, 'expert', offline)).status).toBe('unavailable');
  });
});
