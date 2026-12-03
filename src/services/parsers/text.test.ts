import { describe, expect, it } from 'vitest';
import {
  expandSizes,
  extractHeightRanges,
  extractNumber,
  extractSizeValues,
  findProductReferences,
  findSentence,
  parseFrenchNumber,
} from './text.ts';

describe('parseFrenchNumber', () => {
  it.each([
    ['172,5', 172.5],
    ['3.5', 3.5],
    [' 40 ', 40],
  ])('parses %s', (input, expected) => {
    expect(parseFrenchNumber(input)).toBe(expected);
  });

  it.each(['', 'abc', '1,2,3', '-4'])('rejects %j', (input) => {
    expect(parseFrenchNumber(input)).toBeUndefined();
  });
});

describe('expandSizes', () => {
  it('splits grouped sizes', () => {
    expect(expandSizes('M/L/XL')).toEqual(['M', 'L', 'XL']);
    expect(expandSizes('XS')).toEqual(['XS']);
  });
});

describe('extractSizeValues', () => {
  const cockpit = [
    'Largeur du cintre selon les tailles de vélo : ',
    'XS - 400 mm',
    'S - 420 mm',
    'M/L - 440 mm',
    'XL - 460 mm',
    'Le reach est de 70mm et le drop 130mm.',
    '',
    'Longueur de potence selon la taille du vélo :',
    'XS - 60 mm',
    'XL - 100 mm ',
  ].join('\n');

  it('reads the list after the anchor and expands grouped sizes', () => {
    expect(Object.fromEntries(extractSizeValues(cockpit, /Largeur du cintre/, 'mm'))).toEqual({
      XS: 400,
      S: 420,
      M: 440,
      L: 440,
      XL: 460,
    });
  });

  it('stops at the first non-matching line and reads a second anchored list', () => {
    expect(Object.fromEntries(extractSizeValues(cockpit, /Longueur de potence/, 'mm'))).toEqual({
      XS: 60,
      XL: 100,
    });
  });

  it('handles colons, decimal commas and blank lines before the list', () => {
    const text = 'Hauteur : \n\nXS/S : 300 mm\nM/L/XL : 350 mm\n\nLe flex';
    expect(Object.fromEntries(extractSizeValues(text, /Hauteur/, 'mm'))).toEqual({
      XS: 300,
      S: 300,
      M: 350,
      L: 350,
      XL: 350,
    });
    expect(
      Object.fromEntries(extractSizeValues('Manivelle :\nM/L - 172,5 mm', /Manivelle/, 'mm')),
    ).toEqual({ M: 172.5, L: 172.5 });
  });

  it('returns an empty map when the anchor or the unit is missing', () => {
    expect(extractSizeValues(cockpit, /Absent/, 'mm').size).toBe(0);
    expect(extractSizeValues(cockpit, /Largeur du cintre/, 'kg').size).toBe(0);
  });
});

describe('extractHeightRanges', () => {
  it('reads size chart lines and ignores invalid ranges', () => {
    const text = 'Taille :\nXS : 154 - 165 cm\nXL : 188 - 200 cm\nXXL : 210 - 200 cm\nautre';
    expect(Object.fromEntries(extractHeightRanges(text))).toEqual({
      XS: { minCm: 154, maxCm: 165 },
      XL: { minCm: 188, maxCm: 200 },
    });
  });
});

describe('extractNumber / findSentence', () => {
  it('extracts the captured number', () => {
    expect(extractNumber('mini : 2,5 bar / 38 psi', /mini\s*:\s*([\d,.]+)\s*bar/i)).toBe(2.5);
    expect(extractNumber('rien', /mini\s*:\s*([\d,.]+)/)).toBeUndefined();
  });

  it('finds the sentence containing a pattern', () => {
    const text = 'Première phrase. Si vous êtes entre 2 tailles, prenez la plus petite.\nXS : 1';
    expect(findSentence(text, /entre 2 tailles/)).toBe(
      'Si vous êtes entre 2 tailles, prenez la plus petite.',
    );
  });
});

describe('findProductReferences', () => {
  it('finds 7-digit references with their sentence and ignores other numbers', () => {
    const text =
      'Poids 590g par pneu. Passez en tubeless avec les valves ref 8551979 et le liquide ref 8363393. Cadre 1870gr.';
    expect(findProductReferences(text)).toEqual([
      {
        reference: '8551979',
        sentence: 'Passez en tubeless avec les valves ref 8551979 et le liquide ref 8363393.',
      },
      {
        reference: '8363393',
        sentence: 'Passez en tubeless avec les valves ref 8551979 et le liquide ref 8363393.',
      },
    ]);
  });
});
