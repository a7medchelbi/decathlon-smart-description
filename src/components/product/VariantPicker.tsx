import { useId } from 'react';
import { capitalize } from '../../services/format.ts';
import type { ColorVariant, SizeOffer } from '../../types/product.ts';
import styles from './Hero.module.css';

interface VariantPickerProps {
  variants: readonly ColorVariant[];
  variant: ColorVariant;
  offer: SizeOffer;
  onVariantChange: (variant: ColorVariant) => void;
  onOfferChange: (offer: SizeOffer) => void;
}

/** Colour and size selection with native radio groups (arrow keys work). */
export function VariantPicker({
  variants,
  variant,
  offer,
  onVariantChange,
  onOfferChange,
}: VariantPickerProps) {
  const name = useId();

  return (
    <div className={styles.picker}>
      {variants.length > 1 && (
        <fieldset className={styles.fieldset}>
          <legend className={styles.legend}>
            Couleur : <strong>{capitalize(variant.colorName.value)}</strong>
          </legend>
          <div className={styles.swatches}>
            {variants.map((option) => (
              <label key={option.modelId} className={styles.swatchLabel}>
                <input
                  type="radio"
                  name={`${name}-couleur`}
                  className={styles.swatchInput}
                  checked={option.modelId === variant.modelId}
                  onChange={() => onVariantChange(option)}
                />
                <span
                  className={styles.swatch}
                  style={{ backgroundColor: option.hex.value }}
                  aria-hidden="true"
                />
                <span className="visually-hidden">{option.colorName.value}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>
          Taille : <strong>{offer.size.value}</strong>
        </legend>
        <div className={styles.sizes}>
          {variant.sizes.map((option) => {
            const purchasable = option.purchasableOnline.value;
            return (
              <label
                key={option.skuId}
                className={`${styles.sizeLabel} ${purchasable ? '' : styles.sizeUnavailable}`}
              >
                <input
                  type="radio"
                  name={`${name}-taille`}
                  className={styles.sizeInput}
                  checked={option.skuId === offer.skuId}
                  disabled={!purchasable}
                  onChange={() => onOfferChange(option)}
                />
                <span>{option.size.value}</span>
                {!purchasable && <span className="visually-hidden"> (indisponible en ligne)</span>}
              </label>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}
