import { describe, expect, it } from 'vitest';
import { unavailable } from '../../types/fact.ts';
import type { SizeOffer } from '../../types/product.ts';
import { loadBike, loadSocks } from '../../test/fixtures.ts';
import { resolvePrice } from './offers.ts';

const bikeOffer = loadBike().variants[0]?.sizes[0] as SizeOffer;
const sockOffer = loadSocks().variants[2]?.sizes[0] as SizeOffer;

describe('resolvePrice', () => {
  it('shows the promotion before its end date', () => {
    expect(resolvePrice(bikeOffer, new Date('2026-12-04T08:00:00Z'))).toEqual({
      kind: 'promo',
      price: 1149.99,
      previousPrice: 1349.99,
      discountRatePercent: 14,
      endsAt: '2026-12-05T23:00:00.000Z',
    });
  });

  it('reports an expired promotion at and after the end date without assuming a new price', () => {
    for (const now of ['2026-12-05T23:00:00Z', '2027-01-01T00:00:00Z']) {
      expect(resolvePrice(bikeOffer, new Date(now))).toEqual({
        kind: 'promo-expired',
        lastKnownPrice: 1149.99,
        lastKnownPreviousPrice: 1349.99,
        endedAt: '2026-12-05T23:00:00.000Z',
      });
    }
  });

  it('keeps a promotion without end date active', () => {
    const offer: SizeOffer = {
      ...bikeOffer,
      promo: bikeOffer.promo && {
        ...bikeOffer.promo,
        endsAt: unavailable('Date de fin de promotion non fournie.'),
      },
    };
    expect(resolvePrice(offer, new Date('2030-01-01')).kind).toBe('promo');
  });

  it('returns the regular price when there is no promotion', () => {
    expect(resolvePrice(sockOffer, new Date('2026-12-04'))).toEqual({
      kind: 'regular',
      price: 3.99,
    });
  });
});
