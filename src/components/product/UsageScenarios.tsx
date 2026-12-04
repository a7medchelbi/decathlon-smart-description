import { capitalize, formatNumber } from '../../services/format.ts';
import { isAvailable } from '../../types/fact.ts';
import type { Product } from '../../types/product.ts';
import { SourceBadge } from '../ui/SourceBadge.tsx';
import styles from './Sections.module.css';

/**
 * Real-world use, assembled only from dataset fields: who the product is
 * designed for, practice levels, referenced sports and, for the bike, the
 * published operating limits and storage advice. No scenario is invented.
 */
export function UsageScenarios({ product }: { product: Product }) {
  const bike = product.kind === 'bike' ? product : undefined;
  const limits = bike
    ? [
        isAvailable(bike.maxTotalLoadKg) && {
          label: 'Charge maximale cycliste + équipement',
          value: `${formatNumber(bike.maxTotalLoadKg.value)} kg`,
          source: bike.maxTotalLoadKg.source,
        },
        isAvailable(bike.tyreWidthMm) && {
          label: 'Largeur de pneus',
          value: `${formatNumber(bike.tyreWidthMm.value.min)}–${formatNumber(bike.tyreWidthMm.value.max)} mm`,
          source: bike.tyreWidthMm.source,
        },
        isAvailable(bike.tyrePressureBar) && {
          label: 'Pression des pneus',
          value: `${formatNumber(bike.tyrePressureBar.value.min)}–${formatNumber(bike.tyrePressureBar.value.max)} bar`,
          source: bike.tyrePressureBar.source,
        },
      ].filter((item) => item !== false)
    : [];
  const storage = product.care.storage;

  return (
    <div className={styles.usage}>
      <figure className={styles.usageQuote}>
        <blockquote>{capitalize(product.designedFor.value)}</blockquote>
        <figcaption>
          Conçu pour — texte de la fiche officielle
          <SourceBadge source={product.designedFor.source} subject="Source de « conçu pour »" />
        </figcaption>
      </figure>

      <div className={styles.usageGrid}>
        {product.practiceLevels.length > 0 && (
          <section className={styles.usageBlock} aria-labelledby="usage-niveau">
            <h3 id="usage-niveau">Niveau de pratique</h3>
            <ul className={styles.chips}>
              {product.practiceLevels.map((level) => (
                <li key={level.value} className={styles.chip}>
                  {capitalize(level.value)}
                </li>
              ))}
            </ul>
          </section>
        )}

        {product.sports.length > 0 && (
          <section className={styles.usageBlock} aria-labelledby="usage-sports">
            <h3 id="usage-sports">Pratiques référencées</h3>
            <ul className={styles.chips}>
              {product.sports.map((sport) => (
                <li key={sport.value} className={styles.chip}>
                  {capitalize(sport.value)}
                </li>
              ))}
            </ul>
            {product.sports[0] && (
              <p className={styles.muted}>
                {product.sports.length} pratique{product.sports.length > 1 ? 's' : ''} listée
                {product.sports.length > 1 ? 's' : ''} dans la fiche
                <SourceBadge source={product.sports[0].source} subject="Source des pratiques" />
              </p>
            )}
          </section>
        )}

        {limits.length > 0 && (
          <section className={styles.usageBlock} aria-labelledby="usage-limites">
            <h3 id="usage-limites">Limites d’utilisation</h3>
            <dl className={styles.usageLimits}>
              {limits.map((limit) => (
                <div key={limit.label}>
                  <dt>{limit.label}</dt>
                  <dd>
                    {limit.value}
                    <SourceBadge source={limit.source} subject={`Source : ${limit.label}`} />
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        {bike && isAvailable(storage) && (
          <section className={styles.usageBlock} aria-labelledby="usage-stockage">
            <h3 id="usage-stockage">Entre deux sorties</h3>
            <p className={styles.usageText}>
              {storage.value}
              <SourceBadge source={storage.source} subject="Source du conseil de stockage" />
            </p>
          </section>
        )}
      </div>
    </div>
  );
}
