import { describe, expect, it } from 'vitest';
import { cloneRaw, collectSources, RAW, resolvePath } from '../test/fixtures.ts';
import { loadProduct, parseProduct, PRODUCT_IDS } from './catalog.ts';

describe('parseProduct', () => {
  it('detects the experience kind from the product nature', () => {
    const socks = parseProduct('chaussettes', RAW.chaussettes);
    const bike = parseProduct('velo', RAW.velo);
    expect(socks.ok && socks.product.kind).toBe('textile');
    expect(bike.ok && bike.product.kind).toBe('bike');
  });

  it('returns a readable validation error for invalid data', () => {
    const raw = cloneRaw('velo');
    delete raw.reviews;
    const result = parseProduct('velo', raw);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.kind).toBe('invalid-data');
    expect(result.error.message).toContain('velo.json');
    expect(result.error.kind === 'invalid-data' && result.error.details).toContain('reviews');
  });

  it('rejects data that is not an object', () => {
    const result = parseProduct('chaussettes', null);
    expect(result.ok || result.error.kind).toBe('invalid-data');
  });

  it('reports an unsupported product nature instead of guessing a layout', () => {
    const raw = cloneRaw('velo');
    raw.parentProductNatureLabel = 'ALIMENTATION';
    raw.productNatureGroupLevel2 = { id: '1', label: 'Nutrition' };
    const result = parseProduct('velo', raw);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.kind).toBe('normalization-failed');
    expect(result.error.message).toContain('non pris en charge');
  });
});

describe('loadProduct', () => {
  it.each(PRODUCT_IDS)('loads and normalizes %s', async (id) => {
    const result = await loadProduct(id);
    expect(result.ok).toBe(true);
  });
});

describe('provenance integrity', () => {
  it.each(PRODUCT_IDS)('every dataset path cited by %s resolves to a real value', (id) => {
    const result = parseProduct(id, RAW[id]);
    if (!result.ok) throw new Error('fixture');
    const sources = collectSources(result.product);
    expect(sources.length).toBeGreaterThan(50);

    const unresolved: string[] = [];
    for (const { location, source } of sources) {
      const paths =
        source.kind === 'dataset'
          ? [source.path ?? '']
          : source.kind === 'computed'
            ? (source.inputs ?? [])
                .map((input) => input.path)
                // An absent `availableInStores` is a documented input (count = 0).
                .filter((path) => !path.endsWith('.availableInStores'))
            : [];
      for (const path of paths) {
        if (resolvePath(RAW[id], path) === undefined) unresolved.push(`${location} → ${path}`);
      }
    }
    expect(unresolved).toEqual([]);
  });

  it.each(PRODUCT_IDS)('%s only uses dataset or computed sources', (id) => {
    const result = parseProduct(id, RAW[id]);
    if (!result.ok) throw new Error('fixture');
    const kinds = new Set(collectSources(result.product).map(({ source }) => source.kind));
    expect([...kinds].sort()).toEqual(['computed', 'dataset']);
  });
});
