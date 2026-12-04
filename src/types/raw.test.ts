import { describe, expect, it } from 'vitest';
import { cloneRaw, RAW } from '../test/fixtures.ts';
import { rawProductSchema } from './raw.ts';

describe('rawProductSchema', () => {
  it.each(['chaussettes', 'velo'] as const)('accepts the official %s dataset', (id) => {
    const result = rawProductSchema.safeParse(RAW[id]);
    expect(result.success, result.success ? '' : JSON.stringify(result.error.issues)).toBe(true);
  });

  it('accepts optional fields being absent (socks have no notice / usageRestriction)', () => {
    const parsed = rawProductSchema.parse(RAW.chaussettes);
    expect(parsed.notice).toBeUndefined();
    expect(parsed.usageRestriction).toBeUndefined();
    expect(parsed.climateImpactKgCO2e).toBeDefined();
  });

  it('strips fields the application does not use', () => {
    const parsed = rawProductSchema.parse(RAW.velo) as Record<string, unknown>;
    expect(parsed).not.toHaveProperty('rankings');
    expect(parsed).not.toHaveProperty('categoriesNames');
  });

  it('rejects a product without models', () => {
    const raw = cloneRaw('velo');
    raw.models = [];
    expect(rawProductSchema.safeParse(raw).success).toBe(false);
  });

  it('rejects a price with the wrong type', () => {
    const raw = cloneRaw('velo');
    const models = raw.models as { skus: { price: unknown }[] }[];
    const sku = models[0]?.skus[0];
    if (!sku) throw new Error('fixture');
    sku.price = '1149.99';
    const result = rawProductSchema.safeParse(raw);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(['models', 0, 'skus', 0, 'price']);
  });

  it('rejects an out-of-range rating', () => {
    const raw = cloneRaw('chaussettes');
    raw.reviews = { notation: 7, count: 10 };
    expect(rawProductSchema.safeParse(raw).success).toBe(false);
  });
});
