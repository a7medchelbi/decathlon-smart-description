import { describe, expect, it } from 'vitest';
import { loadBike, loadSocks } from '../../test/fixtures.ts';
import generated from '../../data/generated/descriptions.json';
import { describeFor, fallbackDescription } from './descriptions.ts';
import { buildFactSheet, numbersIn } from './factSheet.ts';
import { LEVELS, validateDescription } from './validate.ts';

const socks = loadSocks();
const bike = loadBike();
const socksSheet = buildFactSheet(socks);
const bikeSheet = buildFactSheet(bike);

describe('fact sheet', () => {
  it('has unique ids and excludes prices', () => {
    for (const sheet of [socksSheet, bikeSheet]) {
      const ids = sheet.map((f) => f.id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(sheet.some((f) => /prix|€/i.test(`${f.label} ${f.value}`))).toBe(false);
    }
  });

  it('extracts French numbers', () => {
    expect(numbersIn('10,88 kg, 700x45C, 2,5 à 3,5 bar')).toEqual([10.88, 700, 45, 2.5, 3.5]);
  });
});

describe('pre-generated descriptions', () => {
  it('pass the validator for every product and level', () => {
    for (const [product, sheet] of [
      [socks, socksSheet],
      [bike, bikeSheet],
    ] as const) {
      for (const level of LEVELS) {
        const result = validateDescription(generated.products[product.id][level], sheet);
        expect(result.ok ? [] : result.issues).toEqual([]);
        expect(describeFor(product, level).origin).toBe('generated');
      }
    }
  });

  it('differ by level', () => {
    const texts = LEVELS.map((l) =>
      describeFor(bike, l)
        .sentences.map((s) => s.text)
        .join(' '),
    );
    expect(new Set(texts).size).toBe(3);
  });
});

describe('validator (adversarial)', () => {
  const one = (text: string, facts: string[]) => ({ sentences: [{ text, facts }] });

  it('rejects a number absent from the cited facts', () => {
    const result = validateDescription(one('Il pèse 9,2 kg.', ['benefit.3']), bikeSheet);
    expect(result.ok).toBe(false);
  });

  it('rejects a true number cited from the wrong fact', () => {
    const result = validateDescription(one('Charge maximale 110 kg.', ['benefit.0']), bikeSheet);
    expect(result.ok).toBe(false);
  });

  it('rejects unknown fact ids, missing citations and bad shapes', () => {
    expect(validateDescription(one('Texte.', ['invented.fact']), bikeSheet).ok).toBe(false);
    expect(validateDescription(one('Texte.', []), bikeSheet).ok).toBe(false);
    expect(validateDescription({ text: 'nope' }, bikeSheet).ok).toBe(false);
  });

  it('rejects unbacked superlatives, prices and stock claims', () => {
    for (const text of [
      'Le meilleur vélo gravel.',
      'Le vélo le plus léger.',
      'Un prix imbattable.',
      'Encore en stock.',
      'Coûte 1149 €.',
    ]) {
      expect(validateDescription(one(text, ['benefit.3']), bikeSheet).ok, text).toBe(false);
    }
  });

  it('accepts a wording used by the cited official text', () => {
    const text = 'Entre deux tailles, prenez la plus petite.';
    expect(validateDescription(one(text, ['betweenSizes']), bikeSheet).ok).toBe(true);
  });
});

describe('fallback', () => {
  it('quotes facts verbatim and always validates', () => {
    for (const sheet of [socksSheet, bikeSheet]) {
      for (const level of LEVELS) {
        const description = fallbackDescription(sheet, level);
        expect(description.sentences.length).toBeGreaterThan(0);
        const result = validateDescription(description, sheet);
        expect(result.ok ? [] : result.issues).toEqual([]);
      }
    }
  });
});
