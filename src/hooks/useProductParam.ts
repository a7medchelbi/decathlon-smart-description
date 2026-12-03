import { useCallback, useSyncExternalStore } from 'react';
import { PRODUCT_IDS } from '../services/catalog.ts';
import type { ProductId } from '../types/product.ts';

export const PRODUCT_PARAM = 'produit';
export const DEFAULT_PRODUCT: ProductId = 'chaussettes';
const NAVIGATE_EVENT = 'produit:navigate';

export type ProductParam =
  | { readonly status: 'valid'; readonly id: ProductId }
  | { readonly status: 'invalid'; readonly value: string };

function isProductId(value: string): value is ProductId {
  return (PRODUCT_IDS as string[]).includes(value);
}

export function productHref(id: ProductId): string {
  return `?${PRODUCT_PARAM}=${id}`;
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener('popstate', onChange);
  window.addEventListener(NAVIGATE_EVENT, onChange);
  return () => {
    window.removeEventListener('popstate', onChange);
    window.removeEventListener(NAVIGATE_EVENT, onChange);
  };
}

const readSearch = () => window.location.search;

/** Reads `?produit=` from the URL; a missing parameter means the default product. */
export function parseProductParam(search: string): ProductParam {
  const value = new URLSearchParams(search).get(PRODUCT_PARAM);
  if (value === null || value === '') return { status: 'valid', id: DEFAULT_PRODUCT };
  return isProductId(value) ? { status: 'valid', id: value } : { status: 'invalid', value };
}

/** URL-backed product selection (back/forward buttons work, links stay shareable). */
export function useProductParam(): {
  param: ProductParam;
  navigate: (id: ProductId) => void;
} {
  const search = useSyncExternalStore(subscribe, readSearch, () => '');
  const navigate = useCallback((id: ProductId) => {
    if (window.location.search === productHref(id)) return;
    window.history.pushState(null, '', productHref(id));
    window.dispatchEvent(new Event(NAVIGATE_EVENT));
  }, []);
  return { param: parseProductParam(search), navigate };
}
