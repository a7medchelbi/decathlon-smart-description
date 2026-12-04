import { useState } from 'react';
import { StatusView } from '../components/ui/StatusView.tsx';
import { productHref } from '../hooks/useProductParam.ts';
import { useProduct } from '../hooks/useProduct.ts';
import { CATALOG, PRODUCT_IDS } from '../services/catalog.ts';
import type { ProductId } from '../types/product.ts';
import { ProductPage } from './ProductPage.tsx';

function ProductLoader({ id, onRetry }: { id: ProductId; onRetry: () => void }) {
  const state = useProduct(id);

  if (state.status === 'loading') {
    return <StatusView tone="loading" title="Chargement du produit…" />;
  }
  if (state.status === 'error') {
    return (
      <StatusView tone="error" title="Impossible d’afficher ce produit">
        <p>{state.error.message}</p>
        {state.error.kind === 'invalid-data' && (
          <details>
            <summary>Détail technique</summary>
            <pre style={{ whiteSpace: 'pre-wrap' }}>{state.error.details}</pre>
          </details>
        )}
        <p>
          <button type="button" onClick={onRetry}>
            Réessayer
          </button>
        </p>
      </StatusView>
    );
  }
  return <ProductPage key={state.product.id} product={state.product} />;
}

/** Loads one product and renders its page, with French loading / error states. */
export function ProductView({ id }: { id: ProductId }) {
  const [attempt, setAttempt] = useState(0);
  return (
    <ProductLoader key={`${id}-${attempt}`} id={id} onRetry={() => setAttempt((n) => n + 1)} />
  );
}

export function InvalidProduct({ value }: { value: string }) {
  return (
    <StatusView tone="info" title="Produit introuvable">
      <p>
        Le produit « {value} » n’existe pas dans ce catalogue. Choisissez l’un des produits
        disponibles :
      </p>
      <ul>
        {PRODUCT_IDS.map((id) => (
          <li key={id}>
            <a href={productHref(id)}>{CATALOG[id].navLabel}</a>
          </li>
        ))}
      </ul>
    </StatusView>
  );
}
