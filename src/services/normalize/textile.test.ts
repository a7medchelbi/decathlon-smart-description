import { describe, expect, it } from 'vitest';
import { isAvailable } from '../../types/fact.ts';
import { loadSocks } from '../../test/fixtures.ts';
import { hiddenVariants, selectableVariants } from '../rules/offers.ts';

const socks = loadSocks();

describe('textile normalization (socks)', () => {
  it('maps identity fields from the dataset', () => {
    expect(socks.name.value).toBe('Chaussettes de sport hautes rs 100');
    expect(socks.brand.value).toBe('DECATHLON');
    expect(socks.name.source).toEqual({
      kind: 'dataset',
      file: 'chaussettes.json',
      path: 'webLabel',
    });
    expect(socks.practiceLevels.map((level) => level.value)).toEqual(['débutant', 'tous niveaux']);
  });

  it('groups attributes and keeps practice level out of them', () => {
    const labels = socks.attributes.map((attribute) => attribute.label);
    expect(labels).not.toContain('niveau de pratique');
    const reinforced = socks.attributes.find((attribute) => attribute.label === 'zones renforcées');
    expect(reinforced?.values.map((value) => value.value)).toEqual([
      'renforts talons',
      'renforts pointes',
    ]);
  });

  it('hides legacy colours (inactive or not sold online) from the selector', () => {
    expect(socks.variants).toHaveLength(4);
    expect(selectableVariants(socks).map((v) => v.colorName.value)).toEqual([
      'blanc ultra',
      'noir fumé',
    ]);
    expect(hiddenVariants(socks).map((v) => v.colorName.value)).toEqual(['noir', 'blanc']);
    const hiddenNotices = socks.notices.filter((notice) => notice.message.includes('masquée'));
    expect(hiddenNotices).toHaveLength(2);
  });

  it('marks contradictory stock flags as not purchasable', () => {
    // "blanc" 43/46: onlineAvailability true but isSkuAvailable false and state CORRUPTED.
    const white = socks.variants.find((v) => v.colorName.value === 'blanc');
    const size = white?.sizes.find((s) => s.size.value === '43/46');
    expect(size?.purchasableOnline.value).toBe(false);
    expect(size?.purchasableOnline.source.kind).toBe('computed');
  });

  it('exposes purchasable sizes in order with per-pair prices from the dataset', () => {
    for (const variant of selectableVariants(socks)) {
      expect(variant.sizes.map((s) => s.size.value)).toEqual(['35/38', '39/42', '43/46']);
      expect(variant.sizes.every((s) => s.purchasableOnline.value)).toBe(true);
      for (const size of variant.sizes) {
        expect(size.price.value).toBe(3.99);
        expect(isAvailable(size.itemQuantity) && size.itemQuantity.value).toBe(3);
        expect(isAvailable(size.pricePerItem) && size.pricePerItem.value).toBe(1.33);
        expect(size.promo).toBeNull();
      }
    }
  });

  it('counts stores without exposing unknown store codes as locations', () => {
    const ultra = socks.variants.find((v) => v.colorName.value === 'blanc ultra');
    expect(ultra?.sizes.map((s) => s.storeCount.value)).toEqual([264, 264, 266]);
  });

  it('flags the warranty unit as unspecified', () => {
    expect(isAvailable(socks.warranty.value) && socks.warranty.value.value).toBe('1');
    expect(isAvailable(socks.warranty.value) && socks.warranty.value.note).toBe(
      'unité non précisée',
    );
    expect(isAvailable(socks.warranty.details)).toBe(false);
  });

  it('keeps climate impact and flags the zero production phase', () => {
    // Exact value of climateImpactKgCO2e.total ("1.4533529135075465").
    expect('totalKg' in socks.climateImpact && socks.climateImpact.totalKg.value).toBe(
      1.4533529135075465,
    );
    expect(socks.notices.some((n) => n.field === 'climateImpactKgCO2e.production')).toBe(true);
  });

  it('exposes the rating and marks review texts as unavailable', () => {
    expect(socks.rating.average.value).toBe(4.76);
    expect(socks.rating.count.value).toBe(6927);
    expect(isAvailable(socks.rating.reviews)).toBe(false);
  });

  it('records the snapshot date notice', () => {
    expect(socks.snapshotDate.value).toBe('2026-11-16T05:48:03.979Z');
    expect(socks.notices.some((n) => n.message.includes('2026-11-16'))).toBe(true);
  });
});
