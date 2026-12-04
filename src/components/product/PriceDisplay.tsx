import {
  formatDateTime,
  formatNumber,
  formatOfferEnd,
  formatPrice,
} from '../../services/format.ts';
import { resolvePrice } from '../../services/rules/offers.ts';
import { isAvailable } from '../../types/fact.ts';
import type { SizeOffer } from '../../types/product.ts';
import { SourceBadge } from '../ui/SourceBadge.tsx';
import styles from './Hero.module.css';

interface PriceDisplayProps {
  offer: SizeOffer;
  now: Date;
}

export function PriceDisplay({ offer, now }: PriceDisplayProps) {
  const status = resolvePrice(offer, now);
  const money = (value: number) => formatPrice(value, offer.currency);

  if (status.kind === 'promo-expired') {
    return (
      <div className={styles.price}>
        <p className={styles.expired}>
          Offre terminée le {formatDateTime(status.endedAt)} : le prix actuel n’est pas indiqué dans
          le jeu de données.
        </p>
        <p className={styles.muted}>
          Dernier prix relevé : {money(status.lastKnownPrice)} (au lieu de{' '}
          {money(status.lastKnownPreviousPrice)})
          <SourceBadge source={offer.price.source} subject="Source du prix" />
        </p>
      </div>
    );
  }

  return (
    <div className={styles.price}>
      <p className={styles.priceLine}>
        <span className={status.kind === 'promo' ? styles.priceCurrentPromo : styles.priceCurrent}>
          {money(status.price)}
        </span>
        <SourceBadge source={offer.price.source} subject="Source du prix" />
        {status.kind === 'promo' && (
          <>
            <s className={styles.previous}>
              <span className="visually-hidden">Prix précédent : </span>
              {money(status.previousPrice)}
            </s>
            {status.discountRatePercent !== undefined && (
              <span className={styles.discount}>−{status.discountRatePercent} %</span>
            )}
          </>
        )}
      </p>
      {status.kind === 'promo' && status.endsAt && (
        <p className={styles.promoEnd}>Offre valable jusqu’au {formatOfferEnd(status.endsAt)}</p>
      )}
      {isAvailable(offer.pricePerItem) && isAvailable(offer.itemQuantity) && (
        <p className={styles.muted}>
          Lot de {formatNumber(offer.itemQuantity.value, 0)}, soit {money(offer.pricePerItem.value)}{' '}
          l’unité
          <SourceBadge source={offer.pricePerItem.source} subject="Source du prix unitaire" />
        </p>
      )}
    </div>
  );
}
