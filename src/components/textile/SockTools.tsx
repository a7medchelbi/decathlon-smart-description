import { useState } from 'react';
import { capitalize, formatNumber, formatPrice } from '../../services/format.ts';
import { isPurchasable, selectableVariants } from '../../services/rules/offers.ts';
import { adviseSockSize } from '../../services/rules/sizing.ts';
import { labTestTopics, quotePacks } from '../../services/rules/textileInsights.ts';
import { isAvailable } from '../../types/fact.ts';
import type { TextileProduct } from '../../types/product.ts';
import { NumberField, parseInput } from '../tools/NumberField.tsx';
import { SourceBadge } from '../ui/SourceBadge.tsx';
import styles from '../tools/Tools.module.css';

interface SockToolProps {
  product: TextileProduct;
  selectedSize: string | null;
  onSelectSize: (size: string) => void;
}

/** Shoe size → sock size, with the colours available in that size. */
export function SockSizeAdvisor({ product, selectedSize, onSelectSize }: SockToolProps) {
  const [shoe, setShoe] = useState('');
  const variants = selectableVariants(product);
  const labels = [...new Set(variants.flatMap((v) => v.sizes.map((s) => s.size.value)))];
  const shoeSize = parseInput(shoe);
  const advice = shoeSize === undefined ? undefined : adviseSockSize(labels, shoeSize);

  return (
    <div className={`${styles.panel} ${styles.split}`}>
      <form className={styles.form} onSubmit={(event) => event.preventDefault()}>
        <NumberField
          label="Votre pointure"
          unit="EU"
          value={shoe}
          onChange={setShoe}
          min={15}
          max={60}
        />
        <p className={styles.hint}>Tailles proposées : {labels.join(', ')}.</p>
      </form>
      <div className={styles.result} aria-live="polite">
        {advice === undefined && <p className={styles.muted}>Indiquez votre pointure.</p>}
        {advice && advice.status !== 'ok' && <p className={styles.warning}>{advice.message}</p>}
        {advice?.status === 'ok' && (
          <>
            <p className={styles.big}>
              <span>{advice.sizes.length > 1 ? 'Entre deux tailles' : 'Votre taille'}</span>
              <strong className={styles.bigValue}>{advice.sizes.join(' ou ')}</strong>
            </p>
            {advice.sizes.length > 1 && (
              <p className={styles.hint}>
                La fiche ne donne pas de conseil entre deux tailles pour ce produit.
              </p>
            )}
            {advice.sizes.map((size) => {
              const colours = variants.filter((v) =>
                v.sizes.some((s) => s.size.value === size && isPurchasable(s)),
              );
              return (
                <div key={size} className={styles.sourceRow}>
                  <span>
                    {size} disponible en ligne en :{' '}
                    {colours.length > 0
                      ? colours.map((v) => v.colorName.value).join(', ')
                      : 'aucune couleur'}
                  </span>
                  {selectedSize === size ? (
                    <span className={styles.pillOk}>Sélectionnée</span>
                  ) : (
                    colours.length > 0 && (
                      <button
                        type="button"
                        className={styles.buttonGhost}
                        onClick={() => onSelectSize(size)}
                      >
                        Choisir {size}
                      </button>
                    )
                  )}
                </div>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}

/** How many packs: pairs and total price, from dataset prices and pack size. */
export function PackCalculator({ product, selectedSize }: Omit<SockToolProps, 'onSelectSize'>) {
  const [lots, setLots] = useState(1);
  const variant = selectableVariants(product)[0];
  const offer =
    variant?.sizes.find((s) => s.size.value === selectedSize) ?? variant?.sizes.find(isPurchasable);
  if (!offer || !isAvailable(offer.itemQuantity)) return null;
  const pairsPerLot = offer.itemQuantity.value;
  const quote = quotePacks(offer, lots);
  const prices = new Set(
    selectableVariants(product).flatMap((v) => v.sizes.map((s) => s.price.value)),
  );

  return (
    <div className={`${styles.panel} ${styles.split}`}>
      <div className={styles.form}>
        <span className={styles.label} id="lots-label">
          Nombre de lots
        </span>
        <div className={styles.stepper} role="group" aria-labelledby="lots-label">
          <button
            type="button"
            aria-label="Un lot de moins"
            disabled={lots <= 1}
            onClick={() => setLots((n) => n - 1)}
          >
            −
          </button>
          <output aria-live="polite">{lots}</output>
          <button
            type="button"
            aria-label="Un lot de plus"
            disabled={lots >= 10}
            onClick={() => setLots((n) => n + 1)}
          >
            +
          </button>
        </div>
        <p className={styles.hint}>
          1 lot = {offer.itemQuantity.value} paires
          <SourceBadge
            source={offer.itemQuantity.source}
            subject="Source du nombre de paires par lot"
          />
        </p>
      </div>
      {quote && (
        <div className={styles.result}>
          <p className={styles.big}>
            <strong className={styles.bigValue}>{quote.items.value} paires</strong>
            <span>
              pour {formatPrice(quote.total.value, offer.currency)}
              <SourceBadge source={quote.total.source} subject="Calcul du prix total" />
            </span>
          </p>
          {isAvailable(offer.pricePerItem) && (
            <p>
              Soit {formatPrice(offer.pricePerItem.value, offer.currency)} la paire
              <SourceBadge source={offer.pricePerItem.source} subject="Source du prix par paire" />
            </p>
          )}
          {prices.size === 1 && (
            <p className={styles.hint}>Même prix pour toutes les couleurs disponibles.</p>
          )}
          <p className={styles.hint}>
            Aucune remise sur quantité n’est indiquée dans les données : le total est simplement
            proportionnel au nombre de lots.
          </p>
        </div>
      )}
      <div className={styles.packStack} aria-hidden="true">
        {Array.from({ length: lots }, (_, lot) => (
          <span key={lot} className={styles.packBox} style={{ ['--k' as string]: lot }}>
            {Array.from({ length: pairsPerLot }, (_, pair) => (
              <span key={pair} className={styles.packPair} />
            ))}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Durability: reinforcements, lab tests, care and climate impact. */
export function DurabilityPanel({ product }: { product: TextileProduct }) {
  const topics = labTestTopics(product);
  const durabilityAttributes = product.attributes.filter((a) =>
    /renforc|irritation|options|épaisseur/i.test(a.label),
  );
  const impact = 'totalKg' in product.climateImpact ? product.climateImpact : undefined;
  const phases = impact
    ? [
        { label: 'Production', fact: impact.productionKg },
        { label: 'Transport', fact: impact.transportKg },
        { label: 'Utilisation', fact: impact.useKg },
        { label: 'Fin de vie', fact: impact.endOfLifeKg },
      ]
    : [];
  const max = Math.max(...phases.map((p) => p.fact.value), 0.0001);

  return (
    <div className={styles.cards}>
      <section className={styles.card} data-tilt="" aria-labelledby="renforts-titre">
        <h3 id="renforts-titre">Conçues pour durer</h3>
        <dl className={styles.dl}>
          {durabilityAttributes.map((a) => (
            <div key={a.label} style={{ display: 'contents' }}>
              <dt>{capitalize(a.label)}</dt>
              <dd>{a.values.map((v) => v.value).join(', ')}</dd>
            </div>
          ))}
        </dl>
        {topics[0] && (
          <>
            <p style={{ margin: 0 }} className={styles.label}>
              Testées en laboratoire
              <SourceBadge source={topics[0].source} subject="Source des tests" />
            </p>
            <ul className={styles.chips} style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {topics.map((t) => (
                <li key={t.value} className={styles.pill}>
                  {capitalize(t.value)}
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <section className={styles.card} data-tilt="" aria-labelledby="lavage-titre">
        <h3 id="lavage-titre">Les faire durer</h3>
        <ul className={styles.list}>
          {[...product.care.instructions, ...product.care.symbols].map((f) => (
            <li key={f.value}>{f.value}</li>
          ))}
        </ul>
      </section>

      {impact && (
        <section className={styles.card} data-tilt="" aria-labelledby="climat-titre">
          <h3 id="climat-titre">Impact climat</h3>
          <p className={styles.big}>
            <strong className={styles.bigValue}>{formatNumber(impact.totalKg.value)}</strong>
            <span>
              kg CO₂e au total
              <SourceBadge source={impact.totalKg.source} subject="Source de l’impact climat" />
            </span>
          </p>
          <div className={styles.bars}>
            {phases.map((p) => (
              <div key={p.label} className={styles.bar}>
                <span>{p.label}</span>
                <span className={styles.barTrack} aria-hidden="true">
                  <span
                    className={styles.barFill}
                    style={{ display: 'block', width: `${(p.fact.value / max) * 100}%` }}
                  />
                </span>
                <span>{formatNumber(p.fact.value, 3)} kg</span>
              </div>
            ))}
          </div>
          <p className={styles.hint}>
            Valeurs du jeu de données. L’unité de référence (lot ou paire) n’est pas précisée, et la
            phase production vaut 0 : à interpréter avec prudence.
          </p>
        </section>
      )}

      <section className={styles.card} data-tilt="" aria-labelledby="seconde-vie-chaussettes">
        <h3 id="seconde-vie-chaussettes">Seconde vie</h3>
        <p className={styles.warning}>
          Aucune information de réparation, de reprise ou de recyclage n’est fournie pour ce
          produit. Le meilleur levier documenté reste l’entretien décrit dans « Les faire durer ».
        </p>
      </section>
    </div>
  );
}
