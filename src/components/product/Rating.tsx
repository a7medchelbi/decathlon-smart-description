import type { CSSProperties } from 'react';
import { formatNumber, plural } from '../../services/format.ts';
import type { Product } from '../../types/product.ts';
import { SourceBadge } from '../ui/SourceBadge.tsx';
import styles from './Hero.module.css';

export function Rating({ rating }: { rating: Product['rating'] }) {
  const average = rating.average.value;
  const percent = `${(average / 5) * 100}%`;
  return (
    <p className={styles.rating}>
      <span className={styles.stars} style={{ '--fill': percent } as CSSProperties}>
        <span aria-hidden="true">★★★★★</span>
      </span>
      <span>
        <strong>{formatNumber(average)}</strong>
        <span className={styles.muted}>/5</span>
        <span className="visually-hidden"> de note moyenne</span>
      </span>
      <span className={styles.muted}>({plural(rating.count.value, 'avis', 'avis')})</span>
      <SourceBadge source={rating.average.source} subject="Source de la note" />
    </p>
  );
}
