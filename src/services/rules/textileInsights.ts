import { computedFact, isAvailable, type DatasetSource, type Fact } from '../../types/fact.ts';
import type { SizeOffer, TextileProduct } from '../../types/product.ts';

/** Lab test topics listed in `labTests` ("… les éléments suivants : a, b et c."). */
export function labTestTopics(product: TextileProduct): Fact<string>[] {
  if (!isAvailable(product.labTests)) return [];
  const { value, source } = product.labTests;
  const list = /suivants\s*:\s*([^.\n]+)/i.exec(value)?.[1];
  if (!list) return [];
  return list
    .split(/,|\bet\b/)
    .map((item) => item.trim().replace(/^la\s+/i, ''))
    .filter((item) => item.length > 0)
    .map((item) => ({ value: item, source }));
}

export interface PackQuote {
  readonly lots: number;
  readonly items: Fact<number>;
  readonly total: Fact<number>;
}

function datasetSource(fact: Fact<unknown>): DatasetSource[] {
  return fact.source.kind === 'dataset' ? [fact.source] : [];
}

/** Pairs and total price for `lots` packs (simple multiplication of dataset values). */
export function quotePacks(offer: SizeOffer, lots: number): PackQuote | undefined {
  if (!isAvailable(offer.itemQuantity) || !Number.isInteger(lots) || lots < 1) return undefined;
  const perLot = offer.itemQuantity.value;
  return {
    lots,
    items: computedFact(
      lots * perLot,
      `${lots} lot${lots > 1 ? 's' : ''} × paires par lot (itemQuantity)`,
      datasetSource(offer.itemQuantity),
    ),
    total: computedFact(
      Math.round(lots * offer.price.value * 100) / 100,
      `${lots} lot${lots > 1 ? 's' : ''} × prix du lot (price)`,
      datasetSource(offer.price),
    ),
  };
}
