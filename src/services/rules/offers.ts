import { isAvailable } from '../../types/fact.ts';
import type { ColorVariant, Product, SizeOffer } from '../../types/product.ts';

export type PriceStatus =
  | { readonly kind: 'regular'; readonly price: number }
  | {
      readonly kind: 'promo';
      readonly price: number;
      readonly previousPrice: number;
      readonly discountRatePercent?: number;
      /** ISO end date; undefined when the dataset gives none. */
      readonly endsAt?: string;
    }
  | {
      /** The promotional price has expired: the current price is not in the dataset. */
      readonly kind: 'promo-expired';
      readonly lastKnownPrice: number;
      readonly lastKnownPreviousPrice: number;
      readonly endedAt: string;
    };

/**
 * Price to display at `now`. After the promotion ends we do NOT assume the
 * price returns to `previousPrice`: the dataset does not say so.
 */
export function resolvePrice(offer: SizeOffer, now: Date): PriceStatus {
  const { promo } = offer;
  if (!promo) return { kind: 'regular', price: offer.price.value };

  const endsAt = isAvailable(promo.endsAt) ? promo.endsAt.value : undefined;
  if (endsAt !== undefined && now.getTime() >= Date.parse(endsAt)) {
    return {
      kind: 'promo-expired',
      lastKnownPrice: offer.price.value,
      lastKnownPreviousPrice: promo.previousPrice.value,
      endedAt: endsAt,
    };
  }
  return {
    kind: 'promo',
    price: offer.price.value,
    previousPrice: promo.previousPrice.value,
    ...(isAvailable(promo.discountRatePercent)
      ? { discountRatePercent: promo.discountRatePercent.value }
      : {}),
    ...(endsAt !== undefined ? { endsAt } : {}),
  };
}

/** Variants shown in the normal selector (legacy/inactive ones are hidden). */
export function selectableVariants(product: Product): ColorVariant[] {
  return product.variants.filter((variant) => !variant.isLegacy.value);
}

/** Variants hidden from the selector, listed in transparency mode. */
export function hiddenVariants(product: Product): ColorVariant[] {
  return product.variants.filter((variant) => variant.isLegacy.value);
}

export function isPurchasable(offer: SizeOffer): boolean {
  return offer.purchasableOnline.value;
}
