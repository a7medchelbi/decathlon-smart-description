import { formatDate, plural } from '../../services/format.ts';
import type { Fact } from '../../types/fact.ts';
import type { SizeOffer } from '../../types/product.ts';
import { SourceBadge } from '../ui/SourceBadge.tsx';
import styles from './Hero.module.css';

interface AvailabilityProps {
  offer: SizeOffer;
  snapshotDate: Fact<string>;
}

export function Availability({ offer, snapshotDate }: AvailabilityProps) {
  const online = offer.purchasableOnline.value;
  const stores = offer.storeCount.value;
  return (
    <div className={styles.availability}>
      <ul className={styles.availabilityList}>
        <li className={online ? styles.ok : styles.ko}>
          <span className={styles.dot} aria-hidden="true" />
          {online ? 'Disponible en ligne' : 'Indisponible en ligne'}
          <SourceBadge
            source={offer.purchasableOnline.source}
            subject="Source de la disponibilité"
          />
        </li>
        <li className={stores > 0 ? styles.ok : styles.ko}>
          <span className={styles.dot} aria-hidden="true" />
          {stores > 0
            ? `Référencé dans ${plural(stores, 'magasin', 'magasins')}`
            : 'Aucun magasin référencé'}
          <SourceBadge source={offer.storeCount.source} subject="Source du nombre de magasins" />
        </li>
      </ul>
      <p className={styles.snapshot}>
        Prix et disponibilités relevés le {formatDate(snapshotDate.value)}, pas en temps réel.
        <SourceBadge source={snapshotDate.source} subject="Source de la date de relevé" />
      </p>
    </div>
  );
}
