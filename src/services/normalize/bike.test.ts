import { describe, expect, it } from 'vitest';
import { isAvailable, type Info } from '../../types/fact.ts';
import type { BikeSizeSpec } from '../../types/product.ts';
import { cloneRaw, loadBike } from '../../test/fixtures.ts';
import { parseProduct } from '../catalog.ts';

const bike = loadBike();

function valueOf<T>(info: Info<T>): T | undefined {
  return isAvailable(info) ? info.value : undefined;
}

function spec(size: string): BikeSizeSpec {
  const found = bike.sizeSpecs.find((s) => s.size === size);
  if (!found) throw new Error(`size ${size} missing`);
  return found;
}

describe('bike normalization (Van Rysel GRVL AF)', () => {
  it('lists every size sold, in order', () => {
    expect(bike.sizeSpecs.map((s) => s.size)).toEqual(['XS', 'S', 'M', 'L', 'XL', 'XXL']);
  });

  it('parses per-size specs from the dataset text, including grouped sizes', () => {
    const m = spec('M');
    expect(valueOf(m.riderHeight)).toEqual({ minCm: 173, maxCm: 180 });
    expect(valueOf(m.handlebarWidthMm)).toBe(440);
    expect(valueOf(m.stemLengthMm)).toBe(80);
    expect(valueOf(m.crankLengthMm)).toBe(172.5);
    expect(valueOf(m.seatpostLengthMm)).toBe(350);
    expect(valueOf(m.weightKg)).toBe(10.88);

    const xs = spec('XS');
    expect(valueOf(xs.riderHeight)).toEqual({ minCm: 154, maxCm: 165 });
    expect(valueOf(xs.handlebarWidthMm)).toBe(400);
    expect(valueOf(xs.stemLengthMm)).toBe(60);
    expect(valueOf(xs.crankLengthMm)).toBe(165);
    expect(valueOf(xs.seatpostLengthMm)).toBe(300);
    expect(valueOf(xs.weightKg)).toBe(10.5);
    expect(valueOf(spec('XL').crankLengthMm)).toBe(175);
  });

  it('marks per-size weights as approximate', () => {
    const weight = spec('L').weightKg;
    expect(isAvailable(weight) && weight.note).toBe('environ');
  });

  it('never extrapolates XXL: every spec is unavailable and a notice explains why', () => {
    const xxl = spec('XXL');
    const specs: Info<unknown>[] = [
      xxl.riderHeight,
      xxl.handlebarWidthMm,
      xxl.stemLengthMm,
      xxl.crankLengthMm,
      xxl.seatpostLengthMm,
      xxl.weightKg,
    ];
    for (const info of specs) {
      expect(isAvailable(info)).toBe(false);
    }
    const notice = bike.notices.find((n) => n.field === 'taille XXL');
    expect(notice?.message).toContain('200 cm');
  });

  it('keeps every conflicting weight value visible without averaging', () => {
    const conflict = bike.conflicts.find((c) => c.field === 'poids du vélo');
    const values = conflict?.candidates.map((c) => c.value).join(' | ') ?? '';
    expect(conflict?.candidates).toHaveLength(4);
    expect(values).toContain('10,5 kg');
    expect(values).toContain('10,88 kg en taille M');
    expect(values).toContain('11.3 kg');
    expect(values).toContain('M 10.88 kg');
    expect(conflict?.resolution).toContain('aucune moyenne');
  });

  it('reads max load, tyre pressure and tyre width ranges', () => {
    expect(valueOf(bike.maxTotalLoadKg)).toBe(110);
    expect(bike.conflicts.some((c) => c.field === 'charge maximale')).toBe(false);
    expect(valueOf(bike.tyrePressureBar)).toEqual({ min: 2.5, max: 3.5 });
    expect(valueOf(bike.tyreWidthMm)).toEqual({ min: 35, max: 50 });
  });

  it('extracts the accessory references quoted in the dataset with their context', () => {
    expect(bike.accessoryReferences.map((a) => a.reference.value)).toEqual([
      '8551979',
      '8363393',
      '8486947',
    ]);
    expect(bike.accessoryReferences[0]?.context.value).toContain('valves');
    expect(bike.accessoryReferences[2]?.context.value).toContain('stickers de protection');
  });

  it('keeps the between-sizes advice and excludes non-applicable attributes', () => {
    expect(valueOf(bike.betweenSizesAdvice)).toContain('plus petite');
    const values = bike.attributes.flatMap((a) => a.values.map((v) => v.value));
    expect(values.some((v) => /non concern/i.test(v))).toBe(false);
    expect(values).toContain('freins à disque hydrauliques');
  });

  it('exposes the promotion with its end date', () => {
    const offer = bike.variants[0]?.sizes[0];
    expect(offer?.price.value).toBe(1149.99);
    expect(offer?.promo?.previousPrice.value).toBe(1349.99);
    expect(valueOf(offer?.promo?.discountRatePercent ?? { unavailable: true, reason: '' })).toBe(
      14,
    );
    expect(valueOf(offer?.promo?.endsAt ?? { unavailable: true, reason: '' })).toBe(
      '2026-12-05T23:00:00.000Z',
    );
  });

  it('counts stores per size (XXL has none listed)', () => {
    expect(bike.variants[0]?.sizes.map((s) => s.storeCount.value)).toEqual([2, 1, 6, 18, 6, 0]);
  });

  it('keeps warranty details, manual link and an unavailable review list', () => {
    expect(valueOf(bike.warranty.details)).toContain('Garantie à vie pour le cadre');
    expect(valueOf(bike.manualUrl)).toMatch(/^https:\/\/.+\.pdf$/);
    expect(isAvailable(bike.rating.reviews)).toBe(false);
  });

  it('records a conflict and keeps the lowest value when max loads disagree', () => {
    const raw = cloneRaw('velo');
    raw.usageRestriction = 'Ne pas dépasser 100 Kg';
    const result = parseProduct('velo', raw);
    if (!result.ok || result.product.kind !== 'bike') throw new Error('fixture');
    expect(valueOf(result.product.maxTotalLoadKg)).toBe(100);
    expect(result.product.conflicts.some((c) => c.field === 'charge maximale')).toBe(true);
  });
});
