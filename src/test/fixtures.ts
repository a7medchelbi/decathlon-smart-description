import chaussettesRaw from '../data/raw/chaussettes.json';
import veloRaw from '../data/raw/velo.json';
import { parseProduct } from '../services/catalog.ts';
import type { BikeProduct, ProductId, TextileProduct } from '../types/product.ts';

export const RAW: Record<ProductId, unknown> = { chaussettes: chaussettesRaw, velo: veloRaw };

/** Deep copy of the official raw data, safe to mutate in tests. */
export function cloneRaw(id: ProductId): Record<string, unknown> {
  return structuredClone(RAW[id]) as Record<string, unknown>;
}

function load(id: ProductId) {
  const result = parseProduct(id, RAW[id]);
  if (!result.ok) throw new Error(`${id}: ${JSON.stringify(result.error)}`);
  return result.product;
}

export function loadSocks(): TextileProduct {
  const product = load('chaussettes');
  if (product.kind !== 'textile') throw new Error('expected textile');
  return product;
}

export function loadBike(): BikeProduct {
  const product = load('velo');
  if (product.kind !== 'bike') throw new Error('expected bike');
  return product;
}

/** Resolves a dataset path such as `models[0].skus[2].price` (`[*]` = first element). */
export function resolvePath(root: unknown, path: string): unknown {
  const tokens = path.match(/[^.[\]]+|\[(?:\d+|\*)\]/g) ?? [];
  let current: unknown = root;
  for (const token of tokens) {
    if (current === null || typeof current !== 'object') return undefined;
    const key = token === '[*]' ? '0' : token.replace(/^\[|\]$/g, '');
    current = (current as Record<string, unknown>)[key];
  }
  return current;
}

export interface FoundSource {
  location: string;
  source: { kind: string; file?: string; path?: string; inputs?: { path: string }[] };
}

/** Walks a normalized product and returns every `source` it contains. */
export function collectSources(node: unknown, location = 'product'): FoundSource[] {
  if (node === null || typeof node !== 'object') return [];
  const record = node as Record<string, unknown>;
  const found: FoundSource[] = [];
  if ('source' in record && typeof record.source === 'object' && record.source !== null) {
    found.push({ location, source: record.source as FoundSource['source'] });
  }
  for (const [key, child] of Object.entries(record)) {
    if (key !== 'source') found.push(...collectSources(child, `${location}.${key}`));
  }
  return found;
}
