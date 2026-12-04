import { capitalize } from '../../services/format.ts';
import { hiddenVariants } from '../../services/rules/offers.ts';
import { isAvailable, type Info } from '../../types/fact.ts';
import type { Product } from '../../types/product.ts';
import { SourceBadge } from '../ui/SourceBadge.tsx';
import styles from './Sections.module.css';

/** Key benefits from `productBenefits`. */
export function Highlights({ product }: { product: Product }) {
  return (
    <ol className={styles.highlights}>
      {product.benefits.map((benefit) => (
        <li
          key={benefit.label.source.kind + benefit.label.value}
          className={styles.highlight}
          data-tilt=""
        >
          <h3 className={styles.highlightTitle}>{capitalize(benefit.label.value)}</h3>
          <p className={styles.highlightText}>
            {benefit.text.value}
            <SourceBadge source={benefit.text.source} subject="Source de cet avantage" />
          </p>
        </li>
      ))}
    </ol>
  );
}

/** Structured attributes (`structurationValues`) as a definition list. */
export function SpecList({ product }: { product: Product }) {
  return (
    <dl className={styles.specs}>
      {product.attributes.map((attribute) => (
        <div key={attribute.label} className={styles.specRow}>
          <dt>{capitalize(attribute.label)}</dt>
          <dd>
            {attribute.values.map((value) => capitalize(value.value)).join(', ')}
            {attribute.values[0] && (
              <SourceBadge
                source={attribute.values[0].source}
                subject={`Source : ${attribute.label}`}
              />
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Sports and practices the product is listed for. */
export function SportsList({ product }: { product: Product }) {
  return (
    <ul className={styles.chips}>
      {product.sports.map((sport) => (
        <li key={sport.value} className={styles.chip}>
          {capitalize(sport.value)}
        </li>
      ))}
    </ul>
  );
}

/** Long-form sections (`functionalities`) as native disclosures. */
export function DetailSections({ product }: { product: Product }) {
  return (
    <div className={styles.details}>
      {product.sections.map((section) => (
        <details key={section.title.value} className={styles.detail}>
          <summary className={styles.detailSummary}>{section.title.value}</summary>
          <p className={styles.detailBody}>
            {section.body.value}
            <SourceBadge source={section.body.source} subject="Source de ce texte" />
          </p>
        </details>
      ))}
    </div>
  );
}

function InfoBlock({ title, info }: { title: string; info: Info<string> }) {
  if (!isAvailable(info)) return null;
  return (
    <div className={styles.careBlock}>
      <h3 className={styles.careTitle}>{title}</h3>
      <p className={styles.careText}>
        {info.value}
        <SourceBadge source={info.source} subject={`Source : ${title}`} />
      </p>
    </div>
  );
}

/** Care, storage, warranty, lab tests and manual. */
export function CareSection({ product }: { product: Product }) {
  const { care, warranty } = product;
  const manual = product.kind === 'bike' ? product.manualUrl : undefined;
  return (
    <div className={styles.care}>
      {care.symbols.length > 0 && (
        <div className={styles.careBlock}>
          <h3 className={styles.careTitle}>Symboles d’entretien</h3>
          <ul className={styles.careList}>
            {care.symbols.map((symbol) => (
              <li key={symbol.value}>{symbol.value}</li>
            ))}
          </ul>
        </div>
      )}
      <InfoBlock title="Conseils d’entretien" info={care.maintenance} />
      <InfoBlock title="Stockage" info={care.storage} />
      {isAvailable(warranty.value) && (
        <div className={styles.careBlock}>
          <h3 className={styles.careTitle}>Garantie</h3>
          <p className={styles.careText}>
            {isAvailable(warranty.details)
              ? warranty.details.value
              : `Valeur indiquée : ${warranty.value.value} (unité non précisée dans les données).`}
            <SourceBadge source={warranty.value.source} subject="Source de la garantie" />
          </p>
        </div>
      )}
      <InfoBlock title="Tests et validation" info={product.labTests} />
      {manual && isAvailable(manual) && (
        <div className={styles.careBlock}>
          <h3 className={styles.careTitle}>Notice</h3>
          <p className={styles.careText}>
            <a href={manual.value} target="_blank" rel="noreferrer">
              Notice d’utilisation (PDF, nouvel onglet)
            </a>
          </p>
        </div>
      )}
    </div>
  );
}

/** Data notices and conflicts, so limitations are visible rather than hidden. */
export function DataTransparency({ product }: { product: Product }) {
  const hidden = hiddenVariants(product);
  const count = product.notices.length + product.conflicts.length;
  return (
    <details className={styles.transparency}>
      <summary className={styles.detailSummary}>
        Transparence des données · {count} remarque{count > 1 ? 's' : ''}
      </summary>
      <div className={styles.transparencyBody}>
        <p>
          Toutes les informations de cette page proviennent du jeu de données officiel du défi (
          {product.file}). Chaque bouton « i » indique le champ d’origine ; « ƒ » signale une valeur
          calculée.
        </p>
        {product.conflicts.length > 0 && (
          <>
            <h3 className={styles.careTitle}>Valeurs contradictoires</h3>
            <ul className={styles.noticeList}>
              {product.conflicts.map((conflict) => (
                <li key={conflict.field}>
                  <strong>{capitalize(conflict.field)}</strong> : {conflict.resolution}
                  <ul>
                    {conflict.candidates.map((candidate) => (
                      <li key={candidate.value}>
                        {candidate.value}
                        <SourceBadge source={candidate.source} subject="Source de cette valeur" />
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </>
        )}
        <h3 className={styles.careTitle}>Remarques</h3>
        <ul className={styles.noticeList}>
          {product.notices.map((notice) => (
            <li key={notice.field + notice.message}>{notice.message}</li>
          ))}
        </ul>
        {hidden.length > 0 && (
          <p className={styles.muted}>
            Couleurs masquées du sélecteur :{' '}
            {hidden.map((variant) => variant.colorName.value).join(', ')}.
          </p>
        )}
      </div>
    </details>
  );
}
