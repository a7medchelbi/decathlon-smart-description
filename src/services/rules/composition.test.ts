import { describe, expect, it } from 'vitest';
import { loadSocks } from '../../test/fixtures.ts';
import { isAvailable, type Fact } from '../../types/fact.ts';
import { parseComposition } from './composition.ts';

const fact = (value: string): Fact<string> => ({
  value,
  source: { kind: 'dataset', file: 'chaussettes.json', path: 'x' },
});

describe('parseComposition', () => {
  it('reads the official sock composition, largest share first', () => {
    const composition = loadSocks().variants[0]?.composition;
    if (!composition || !isAvailable(composition)) throw new Error('fixture without composition');
    expect(parseComposition(composition)).toEqual([
      { name: 'Coton', percent: 79 },
      { name: 'Polyester', percent: 18 },
      { name: 'Polyamide', percent: 2 },
      { name: 'Élasthanne', percent: 1 },
    ]);
  });

  it('accepts French decimal commas', () => {
    expect(parseComposition(fact('Tige : 99,5 % Coton, 0,5 % Élasthanne'))).toHaveLength(2);
  });

  it('returns nothing when the text does not add up to 100 %', () => {
    expect(parseComposition(fact('80% Coton, 10% Polyester'))).toEqual([]);
    expect(parseComposition(fact('Coton majoritaire'))).toEqual([]);
  });
});
