import { useState } from 'react';
import { capitalize } from '../../services/format.ts';
import { isPurchasable, selectableVariants } from '../../services/rules/offers.ts';
import type { ColorVariant, Product, SizeOffer } from '../../types/product.ts';
import { SourceBadge } from '../ui/SourceBadge.tsx';
import { Availability } from './Availability.tsx';
import { PriceDisplay } from './PriceDisplay.tsx';
import { Rating } from './Rating.tsx';
import { VariantPicker } from './VariantPicker.tsx';
import { Showroom } from '../showroom/Showroom.tsx';
import styles from './Hero.module.css';

interface ProductHeroProps {
  product: Product;
  eyebrow: string;
  /** Size label chosen by the user (buy box or size advisor). */
  selectedSize: string | null;
  onSizeChange: (size: string) => void;
}

function defaultOffer(variant: ColorVariant): SizeOffer | undefined {
  return variant.sizes.find(isPurchasable) ?? variant.sizes[0];
}

export function ProductHero({ product, eyebrow, selectedSize, onSizeChange }: ProductHeroProps) {
  const variants = selectableVariants(product);
  const [variant, setVariant] = useState<ColorVariant | undefined>(variants[0]);
  const [now] = useState(() => new Date());

  // The chosen size is kept across colours when it is purchasable in the new colour.
  const offer = variant
    ? (variant.sizes.find((s) => s.size.value === selectedSize && isPurchasable(s)) ??
      defaultOffer(variant))
    : undefined;

  return (
    <section className={styles.hero} aria-labelledby="titre-produit" id="achat">
      <div className={styles.heroGrid}>
        <div className={styles.intro}>
          <p className={styles.eyebrow}>
            <span className={styles.signal} aria-hidden="true" />
            {eyebrow} · {capitalize(product.nature.value)}
          </p>
          <p className={styles.brand}>{product.brand.value}</p>
          <div className={styles.titleRow}>
            <h1 id="titre-produit" className={styles.title} tabIndex={-1}>
              {product.name.value}
            </h1>
            <SourceBadge source={product.name.source} subject="Source du nom" />
          </div>
          <Rating rating={product.rating} />
          <p className={styles.catchline}>{product.catchline.value}</p>

          {product.practiceLevels.length > 0 && (
            <p className={styles.levels}>
              <span className={styles.muted}>Niveau :</span>
              {product.practiceLevels.map((level) => (
                <span key={level.value} className={styles.levelChip}>
                  {capitalize(level.value)}
                </span>
              ))}
            </p>
          )}
        </div>

        <div className={styles.stage}>
          {variant && <Showroom key={variant.modelId} product={product} variant={variant} />}
        </div>

        <div className={styles.console}>
          {variant && offer ? (
            <div className={styles.buyBox}>
              <PriceDisplay offer={offer} now={now} />
              <VariantPicker
                variants={variants}
                variant={variant}
                offer={offer}
                onVariantChange={setVariant}
                onOfferChange={(next: SizeOffer) => onSizeChange(next.size.value)}
              />
              <Availability offer={offer} snapshotDate={product.snapshotDate} />
            </div>
          ) : (
            <p className={styles.expired}>
              Aucune déclinaison de ce produit n’est proposée à la vente en ligne dans le jeu de
              données.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
