import { formatNumber } from '../../services/format.ts';
import { extractStandards, maintenanceRoutine } from '../../services/rules/bikeInsights.ts';
import { isAvailable } from '../../types/fact.ts';
import type { BikeProduct } from '../../types/product.ts';
import { SourceBadge } from '../ui/SourceBadge.tsx';
import styles from '../tools/Tools.module.css';

/** Workshop, repairability and second-life information, strictly from the dataset. */
export function RepairPassport({ product }: { product: BikeProduct }) {
  const routine = maintenanceRoutine(product);
  const standards = extractStandards(product);
  const variant = product.variants.find((v) => !v.isLegacy.value) ?? product.variants[0];
  const pressure = product.tyrePressureBar;

  return (
    <div className={styles.form}>
      <h3>Routine d’entretien</h3>
      <ol className={styles.timeline}>
        {routine.map((step) => (
          <li key={step.when} className={styles.step}>
            <span className={styles.stepTitle}>{step.when}</span>
            {step.actions.map((action) => (
              <p key={action.value} style={{ margin: 0, whiteSpace: 'pre-line' }}>
                {action.value}
                <SourceBadge source={action.source} subject="Source de ce conseil" />
              </p>
            ))}
            {step.when === 'Avant chaque sortie' && isAvailable(pressure) && (
              <p className={styles.pill} style={{ alignSelf: 'flex-start' }}>
                Pression : {formatNumber(pressure.value.min)} à {formatNumber(pressure.value.max)}{' '}
                bar
                <SourceBadge source={pressure.source} subject="Source de la pression des pneus" />
              </p>
            )}
          </li>
        ))}
      </ol>

      <div className={styles.cards}>
        <section className={styles.card} data-tilt="" aria-labelledby="garantie-titre">
          <h3 id="garantie-titre">Garantie</h3>
          {isAvailable(product.warranty.details) ? (
            <p style={{ margin: 0 }}>
              {product.warranty.details.value}
              <SourceBadge
                source={product.warranty.details.source}
                subject="Source de la garantie"
              />
            </p>
          ) : (
            <p className={styles.muted}>Détail de garantie non fourni.</p>
          )}
        </section>

        <section className={styles.card} data-tilt="" aria-labelledby="reparabilite-titre">
          <h3 id="reparabilite-titre">Réparabilité</h3>
          <p style={{ margin: 0 }}>
            {standards.length} standards et compatibilités sont documentés par la fiche (axes,
            boîtier de pédalier, disques, diamètres de cintre et de tige de selle…).
          </p>
          <p className={styles.hint}>
            Explication générale : des pièces aux standards documentés sont plus simples à
            identifier et à remplacer.
            <SourceBadge source={{ kind: 'editorial' }} subject="Nature de cette explication" />
          </p>
          {variant && isAvailable(variant.sparePartsUrl) && (
            <p className={styles.pillOk} style={{ alignSelf: 'flex-start' }}>
              Page de pièces détachées référencée
              <SourceBadge
                source={variant.sparePartsUrl.source}
                subject="Source des pièces détachées"
              />
            </p>
          )}
          {isAvailable(product.manualUrl) && (
            <a href={product.manualUrl.value} target="_blank" rel="noreferrer">
              Notice d’utilisation (PDF, nouvel onglet)
            </a>
          )}
        </section>

        <section className={styles.card} data-tilt="" aria-labelledby="atelier-titre">
          <h3 id="atelier-titre">Atelier et magasins</h3>
          {variant && (
            <dl className={styles.dl}>
              {variant.sizes.map((offer) => (
                <div key={offer.skuId} style={{ display: 'contents' }}>
                  <dt>Taille {offer.size.value}</dt>
                  <dd>
                    {offer.storeCount.value} magasin{offer.storeCount.value > 1 ? 's' : ''}
                  </dd>
                </div>
              ))}
            </dl>
          )}
          <p className={styles.hint}>
            Présence du vélo en magasin, au relevé du jeu de données. Les noms des magasins et les
            créneaux d’atelier ne sont pas fournis : la réservation n’est pas simulée.
          </p>
        </section>

        <section className={styles.card} data-tilt="" aria-labelledby="seconde-vie-titre">
          <h3 id="seconde-vie-titre">Seconde vie</h3>
          <p style={{ margin: 0 }}>
            Ce qui, dans la fiche officielle, soutient une longue durée de vie : garantie à vie du
            cadre, tests en laboratoire et sur le terrain, pièces standard documentées.
          </p>
          {isAvailable(product.labTests) && (
            <p className={styles.hint}>
              Tests : {product.labTests.value.split('\n')[1] ?? product.labTests.value}
              <SourceBadge source={product.labTests.source} subject="Source des tests" />
            </p>
          )}
          <p className={styles.warning}>
            Les conditions officielles de reprise ou de revente Decathlon ne figurent pas dans le
            jeu de données et n’ont pas pu être vérifiées : elles ne sont pas affichées.
          </p>
        </section>
      </div>
    </div>
  );
}
