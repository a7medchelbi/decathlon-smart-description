import { useState } from 'react';
import { LevelDescription } from '../components/personal/LevelDescription.tsx';
import { PriceDisplay } from '../components/product/PriceDisplay.tsx';
import { setPreferences } from '../hooks/usePreferences.ts';
import { formatNumber } from '../services/format.ts';
import { isPurchasable, selectableVariants } from '../services/rules/offers.ts';
import { isAvailable } from '../types/fact.ts';
import type { Product } from '../types/product.ts';

/**
 * Simplified reading mode: one column, plain-language (beginner) text, only
 * the essentials, no gallery, tables or pop-ups to explore.
 */
export function SimpleReading({ product }: { product: Product }) {
  const [now] = useState(() => new Date());
  const variants = selectableVariants(product);
  const offer = variants.flatMap((v) => v.sizes).find(isPurchasable);
  const sizes = [
    ...new Set(variants.flatMap((v) => v.sizes.filter(isPurchasable).map((s) => s.size.value))),
  ];
  const colours = variants.map((v) => v.colorName.value);

  return (
    <article className="simple-reading container">
      <p className="simple-reading__mode">Lecture simplifiée</p>
      <h1 id="titre-produit" tabIndex={-1}>
        {product.name.value}
      </h1>

      <h2>En quelques mots</h2>
      <LevelDescription
        product={product}
        level="debutant"
        suggested="debutant"
        onLevelChange={() => undefined}
        compact
      />

      <h2>L’essentiel</h2>
      <dl className="simple-reading__facts">
        {offer && (
          <>
            <dt>Prix</dt>
            <dd>
              <PriceDisplay offer={offer} now={now} />
            </dd>
          </>
        )}
        {sizes.length > 0 && (
          <>
            <dt>Tailles disponibles en ligne</dt>
            <dd>{sizes.join(', ')}</dd>
          </>
        )}
        {colours.length > 0 && (
          <>
            <dt>Couleurs</dt>
            <dd>{colours.join(', ')}</dd>
          </>
        )}
        <dt>Avis</dt>
        <dd>
          {formatNumber(product.rating.average.value)} sur 5, d’après{' '}
          {formatNumber(product.rating.count.value)} avis
        </dd>
        {product.care.instructions.length > 0 && (
          <>
            <dt>Entretien</dt>
            <dd>
              <ul>
                {product.care.instructions.map((c) => (
                  <li key={c.value}>{c.value}</li>
                ))}
              </ul>
            </dd>
          </>
        )}
        {isAvailable(product.warranty.details) && (
          <>
            <dt>Garantie</dt>
            <dd>{product.warranty.details.value}</dd>
          </>
        )}
      </dl>

      <button type="button" onClick={() => setPreferences({ simpleReading: false })}>
        Revenir à la fiche complète
      </button>
    </article>
  );
}
