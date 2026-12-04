import { z } from 'zod';
import type { DatasetFile } from '../types/fact.ts';
import type { Product, ProductId } from '../types/product.ts';
import { rawProductSchema } from '../types/raw.ts';
import { normalizeProduct } from './normalize/index.ts';

interface CatalogEntry {
  readonly file: DatasetFile;
  /** Navigation label for the product switcher (not a product specification). */
  readonly navLabel: string;
  /** Lazy import: each dataset is its own chunk, loaded only when needed. */
  readonly load: () => Promise<unknown>;
}

export const CATALOG: Readonly<Record<ProductId, CatalogEntry>> = {
  chaussettes: {
    file: 'chaussettes.json',
    navLabel: 'Chaussettes',
    load: () => import('../data/raw/chaussettes.json').then((module) => module.default),
  },
  velo: {
    file: 'velo.json',
    navLabel: 'Vélo gravel',
    load: () => import('../data/raw/velo.json').then((module) => module.default),
  },
};

export const PRODUCT_IDS = Object.keys(CATALOG) as ProductId[];

export type LoadError =
  | { readonly kind: 'load-failed'; readonly message: string }
  | { readonly kind: 'invalid-data'; readonly message: string; readonly details: string }
  | { readonly kind: 'normalization-failed'; readonly message: string };

export type LoadResult =
  | { readonly ok: true; readonly product: Product }
  | { readonly ok: false; readonly error: LoadError };

/** Validates raw JSON and normalizes it. Pure and synchronous (used by tests). */
export function parseProduct(id: ProductId, data: unknown): LoadResult {
  const { file } = CATALOG[id];
  const parsed = rawProductSchema.safeParse(data);
  if (!parsed.success) {
    return {
      ok: false,
      error: {
        kind: 'invalid-data',
        message: `Le fichier ${file} ne respecte pas le format attendu.`,
        details: z.prettifyError(parsed.error),
      },
    };
  }
  try {
    return { ok: true, product: normalizeProduct(id, file, parsed.data) };
  } catch (error) {
    return {
      ok: false,
      error: {
        kind: 'normalization-failed',
        message: error instanceof Error ? error.message : `Normalisation impossible (${file}).`,
      },
    };
  }
}

export async function loadProduct(id: ProductId): Promise<LoadResult> {
  let data: unknown;
  try {
    data = await CATALOG[id].load();
  } catch {
    return {
      ok: false,
      error: {
        kind: 'load-failed',
        message: `Impossible de charger les données du produit (${CATALOG[id].file}).`,
      },
    };
  }
  return parseProduct(id, data);
}
