import { useEffect, useState } from 'react';
import { loadProduct, type LoadError, type LoadResult } from '../services/catalog.ts';
import type { Product, ProductId } from '../types/product.ts';

export type ProductState =
  | { readonly status: 'loading' }
  | { readonly status: 'ready'; readonly product: Product }
  | { readonly status: 'error'; readonly error: LoadError };

/** Successful loads are cached: switching back to a product is instant. */
const cache = new Map<ProductId, LoadResult>();

function toState(result: LoadResult): ProductState {
  return result.ok
    ? { status: 'ready', product: result.product }
    : { status: 'error', error: result.error };
}

export function useProduct(id: ProductId | null): ProductState {
  const [loaded, setLoaded] = useState<{ id: ProductId; result: LoadResult } | null>(null);

  useEffect(() => {
    if (id === null || cache.has(id)) return;
    let cancelled = false;
    void loadProduct(id).then((result) => {
      if (result.ok) cache.set(id, result);
      if (!cancelled) setLoaded({ id, result });
    });
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (id === null) return { status: 'loading' };
  const cached = cache.get(id);
  if (cached) return toState(cached);
  if (loaded?.id === id) return toState(loaded.result);
  return { status: 'loading' };
}
