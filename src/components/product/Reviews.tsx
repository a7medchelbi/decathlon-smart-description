import { formatNumber } from '../../services/format.ts';
import type { Product } from '../../types/product.ts';
import { SourceBadge } from '../ui/SourceBadge.tsx';
import styles from './Sections.module.css';

/**
 * Customer reviews. The dataset holds the average and the count only: the
 * sorting and summary engine (services/rules/reviews.ts) stays idle rather
 * than showing invented or paraphrased reviews.
 */
export function Reviews({ product }: { product: Product }) {
  const { average, count, reviews } = product.rating;
  return (
    <div className={styles.reviews}>
      <p className={styles.reviewScore}>
        <strong>{formatNumber(average.value)}</strong>
        <span>/5</span>
        <SourceBadge source={average.source} subject="Source de la note" />
      </p>
      <p>
        Note moyenne calculée sur {formatNumber(count.value)} avis
        <SourceBadge source={count.source} subject="Source du nombre d’avis" />
      </p>
      {'reason' in reviews && (
        <p className={styles.reviewNote}>
          Le texte des avis ne fait pas partie des données officielles. Le tri des avis selon votre
          niveau et votre taille, et leur résumé, sont prêts mais restent désactivés : nous
          n’affichons ni avis inventés ni résumé sans source.
        </p>
      )}
    </div>
  );
}
