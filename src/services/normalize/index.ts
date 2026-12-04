import type { DatasetFile } from '../../types/fact.ts';
import type { Product, ProductId, ProductKind } from '../../types/product.ts';
import type { RawProduct } from '../../types/raw.ts';
import { normalizeBike } from './bike.ts';
import { createContext } from './common.ts';
import { normalizeTextile } from './textile.ts';

export class UnsupportedProductError extends Error {
  constructor(nature: string) {
    super(`Type de produit non pris en charge : « ${nature} ».`);
    this.name = 'UnsupportedProductError';
  }
}

/** Chooses the experience from the dataset's product nature, never from categories. */
export function detectKind(raw: RawProduct): ProductKind {
  if (raw.parentProductNatureLabel === 'HABILLEMENT') return 'textile';
  if (raw.productNatureGroupLevel2.label === 'Vélo') return 'bike';
  throw new UnsupportedProductError(`${raw.parentProductNatureLabel} / ${raw.natureLabel}`);
}

export function normalizeProduct(id: ProductId, file: DatasetFile, raw: RawProduct): Product {
  const ctx = createContext(id, file);
  switch (detectKind(raw)) {
    case 'textile':
      return normalizeTextile(ctx, raw);
    case 'bike':
      return normalizeBike(ctx, raw);
  }
}
