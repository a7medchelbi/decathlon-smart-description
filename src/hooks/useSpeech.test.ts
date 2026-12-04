import { describe, expect, it } from 'vitest';
import { splitSentences } from './useSpeech.ts';

describe('splitSentences', () => {
  it('splits on sentence punctuation and keeps decimals', () => {
    expect(
      splitSentences('Pression de 2,5 à 3,5 bar. Entre deux tailles ? Prenez la plus petite.'),
    ).toEqual(['Pression de 2,5 à 3,5 bar.', 'Entre deux tailles ?', 'Prenez la plus petite.']);
  });
});
