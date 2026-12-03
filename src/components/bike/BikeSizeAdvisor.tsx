import { useState } from 'react';
import { isAvailable } from '../../types/fact.ts';
import { adviseBikeSize, type AdviceSource } from '../../services/rules/sizing.ts';
import type { BikeProduct } from '../../types/product.ts';
import { NumberField, parseInput } from '../tools/NumberField.tsx';
import { SourceBadge } from '../ui/SourceBadge.tsx';
import styles from '../tools/Tools.module.css';

const SOURCE_LABEL: Record<AdviceSource, string> = {
  texte: 'Guide des tailles (texte officiel)',
  schéma: 'Schéma officiel des tailles',
  entrejambe: 'Entrejambe (schéma officiel)',
};

interface BikeSizeAdvisorProps {
  product: BikeProduct;
  selectedSize: string | null;
  onSelectSize: (size: string) => void;
}

export function BikeSizeAdvisor({ product, selectedSize, onSelectSize }: BikeSizeAdvisorProps) {
  const [height, setHeight] = useState('');
  const [inseam, setInseam] = useState('');
  const heightCm = parseInput(height);
  const inseamCm = parseInput(inseam);
  const advice = heightCm === undefined ? undefined : adviseBikeSize(product, heightCm, inseamCm);
  const textSource = product.sizeSpecs.find((s) => isAvailable(s.riderHeight))?.riderHeight;
  const chartSource = product.fitChart[0]?.riderHeightCm;

  return (
    <div className={`${styles.panel} ${styles.split}`}>
      <form className={styles.form} onSubmit={(event) => event.preventDefault()}>
        <NumberField
          label="Votre taille"
          unit="cm"
          value={height}
          onChange={setHeight}
          min={100}
          max={230}
        />
        <NumberField
          label="Votre entrejambe (facultatif)"
          hint="Mesure du sol à l’entrejambe, pieds nus."
          unit="cm"
          value={inseam}
          onChange={setInseam}
          min={50}
          max={120}
          step={0.1}
        />
        <p className={styles.hint}>
          Sources : guide des tailles
          {textSource && isAvailable(textSource) && (
            <SourceBadge source={textSource.source} subject="Source du guide des tailles" />
          )}{' '}
          et schéma officiel du vélo
          {chartSource && (
            <SourceBadge source={chartSource.source} subject="Source du schéma des tailles" />
          )}
          .
        </p>
      </form>

      <div className={styles.result} aria-live="polite">
        {advice === undefined && (
          <p className={styles.muted}>Indiquez votre taille pour obtenir une recommandation.</p>
        )}
        {advice && advice.status !== 'ok' && <p className={styles.warning}>{advice.message}</p>}
        {advice?.status === 'ok' && (
          <>
            <p className={styles.big}>
              <span>Taille recommandée</span>
              <strong className={styles.bigValue}>{advice.recommended}</strong>
            </p>
            <ul className={styles.list}>
              {advice.suggestions.map((s) => (
                <li key={s.source}>
                  {SOURCE_LABEL[s.source]} : <strong>{s.sizes.join(' ou ')}</strong>
                  {s.sizes.length > 1 && <> → {s.pick}</>}
                </li>
              ))}
            </ul>
            {(!advice.agreement || advice.suggestions.some((s) => s.sizes.length > 1)) &&
              isAvailable(product.betweenSizesAdvice) && (
                <p className={styles.warning}>
                  {advice.agreement
                    ? 'Vous êtes entre deux tailles. '
                    : 'Les sources officielles ne donnent pas la même taille. '}
                  Conseil officiel : « {product.betweenSizesAdvice.value} »
                  <SourceBadge
                    source={product.betweenSizesAdvice.source}
                    subject="Source du conseil entre deux tailles"
                  />
                </p>
              )}
            {selectedSize === advice.recommended ? (
              <p className={styles.pillOk}>Taille {advice.recommended} sélectionnée</p>
            ) : (
              <button
                type="button"
                className={styles.button}
                onClick={() => onSelectSize(advice.recommended)}
              >
                Choisir la taille {advice.recommended}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
