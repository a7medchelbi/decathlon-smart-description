import { describe, expect, it } from 'vitest';
import { capitalize, formatDateTime, formatNumber, formatPrice, plural } from './format.ts';
import { imageUrl } from './media.ts';
import { describeSource } from './provenance.ts';

// Intl uses narrow no-break spaces in fr-FR; normalise them for readable assertions.
const clean = (text: string) => text.replace(/\s/g, ' ');

describe('format', () => {
  it('formats prices, numbers and Paris dates in French', () => {
    expect(clean(formatPrice(1149.99, 'EUR'))).toBe('1 149,99 €');
    expect(clean(formatNumber(10.88))).toBe('10,88');
    expect(formatDateTime('2026-12-05T23:00:00.000Z')).toBe('6 décembre 2026 à 00:00');
    expect(capitalize('débutant')).toBe('Débutant');
    expect(clean(plural(6927, 'avis', 'avis'))).toBe('6 927 avis');
    expect(plural(1, 'magasin', 'magasins')).toBe('1 magasin');
  });
});

describe('imageUrl', () => {
  it('requests a resized image from the Decathlon CDN only', () => {
    expect(imageUrl('https://contents.mediadecathlon.com/p1/k$a/picture.jpg', 800)).toBe(
      'https://contents.mediadecathlon.com/p1/k$a/picture.jpg?format=auto&f=800x800',
    );
    expect(imageUrl('https://example.org/a.jpg', 800)).toBe('https://example.org/a.jpg');
  });
});

describe('describeSource', () => {
  it('describes dataset and computed sources', () => {
    expect(describeSource({ kind: 'dataset', file: 'velo.json', path: 'webLabel' })).toEqual({
      label: 'Donnée officielle',
      details: ['Jeu de données Decathlon · velo.json', 'Champ : webLabel'],
    });
    const computed = describeSource({
      kind: 'computed',
      formula: 'price / itemQuantity',
      inputs: [{ kind: 'dataset', file: 'chaussettes.json', path: 'models[0].skus[0].price' }],
    });
    expect(computed.label).toBe('Valeur calculée');
    expect(computed.details).toContain('À partir de : chaussettes.json › models[0].skus[0].price');
  });
});
