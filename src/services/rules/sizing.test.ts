import { describe, expect, it } from 'vitest';
import { loadBike } from '../../test/fixtures.ts';
import { adviseBikeSize, adviseSockSize, parseShoeRange, sizesForValue } from './sizing.ts';

const bike = loadBike();

describe('sizesForValue', () => {
  const ranges = [
    { size: 'A', min: 10, max: 20 },
    { size: 'B', min: 20, max: 30 },
    { size: 'C', min: 30.5, max: 40 },
  ];
  it('returns every range containing the value (shared boundary → two sizes)', () => {
    expect(sizesForValue(ranges, 15)).toEqual(['A']);
    expect(sizesForValue(ranges, 20)).toEqual(['A', 'B']);
  });
  it('returns both neighbours for a value in a gap, nothing outside', () => {
    expect(sizesForValue(ranges, 30.2)).toEqual(['B', 'C']);
    expect(sizesForValue(ranges, 5)).toEqual([]);
    expect(sizesForValue(ranges, 41)).toEqual([]);
  });
});

describe('adviseBikeSize', () => {
  it('recommends the size when the text guide and the official chart agree', () => {
    const advice = adviseBikeSize(bike, 175);
    expect(advice).toMatchObject({ status: 'ok', recommended: 'M', agreement: true });
  });

  it('applies the official "take the smaller size" advice at a boundary', () => {
    expect(adviseBikeSize(bike, 165)).toMatchObject({ status: 'ok', recommended: 'XS' });
  });

  it('shows disagreement between sources and proposes the smaller size', () => {
    const advice = adviseBikeSize(bike, 181);
    expect(advice).toMatchObject({ status: 'ok', recommended: 'M', agreement: false });
    if (advice.status !== 'ok') return;
    expect(advice.suggestions.map((s) => [s.source, s.pick])).toEqual([
      ['texte', 'L'],
      ['schéma', 'M'],
    ]);
  });

  it('uses the inseam ranges of the official chart when given', () => {
    const advice = adviseBikeSize(bike, 178, 88);
    expect(advice.status === 'ok' && advice.suggestions.at(-1)).toEqual({
      source: 'entrejambe',
      sizes: ['L'],
      pick: 'L',
    });
  });

  it('never extrapolates outside published ranges and never suggests XXL', () => {
    expect(adviseBikeSize(bike, 150).status).toBe('out-of-range');
    expect(adviseBikeSize(bike, 205).status).toBe('out-of-range');
    for (let height = 154; height <= 200; height++) {
      const advice = adviseBikeSize(bike, height);
      expect(advice.status === 'ok' && advice.recommended).not.toBe('XXL');
    }
  });

  it('rejects implausible measurements', () => {
    expect(adviseBikeSize(bike, Number.NaN).status).toBe('invalid');
    expect(adviseBikeSize(bike, 175, 10).status).toBe('invalid');
  });
});

describe('adviseSockSize', () => {
  const labels = ['35/38', '39/42', '43/46'];
  it('parses sock size labels', () => {
    expect(parseShoeRange('39/42')).toEqual({ size: '39/42', min: 39, max: 42 });
    expect(parseShoeRange('M')).toBeUndefined();
  });
  it('finds the sock size for a shoe size', () => {
    expect(adviseSockSize(labels, 42)).toEqual({ status: 'ok', sizes: ['39/42'] });
    expect(adviseSockSize(labels, 38.5)).toEqual({ status: 'ok', sizes: ['35/38', '39/42'] });
  });
  it('reports uncovered and invalid sizes', () => {
    expect(adviseSockSize(labels, 47).status).toBe('out-of-range');
    expect(adviseSockSize(labels, 0).status).toBe('invalid');
  });
});
