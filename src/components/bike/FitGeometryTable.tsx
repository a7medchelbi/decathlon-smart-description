import { Fragment, useEffect, useId, useRef, type ReactNode } from 'react';
import { formatNumber } from '../../services/format.ts';
import { imageUrl } from '../../services/media.ts';
import { isAvailable, type Info, type Source } from '../../types/fact.ts';
import type { BikeProduct, Range } from '../../types/product.ts';
import { SourceBadge } from '../ui/SourceBadge.tsx';
import styles from '../tools/Tools.module.css';

interface Row {
  label: string;
  unit: string;
  cells: Record<string, Info<number | Range> | undefined>;
}

const fmt = (value: number | Range, unit: string) =>
  typeof value === 'number'
    ? `${formatNumber(value)}${unit === '°' ? '°' : ''}`
    : `${formatNumber(value.min)}–${formatNumber(value.max)}`;

function firstSource(row: Row): Source | undefined {
  for (const cell of Object.values(row.cells)) if (cell && isAvailable(cell)) return cell.source;
  return undefined;
}

interface FitGeometryTableProps {
  product: BikeProduct;
  selectedSize: string | null;
}

/** Size-by-size fit and geometry table; the selected size column is highlighted. */
export function FitGeometryTable({ product, selectedSize }: FitGeometryTableProps) {
  const sizes = product.sizeSpecs.map((s) => s.size);
  const captionId = useId();
  const wrapRef = useRef<HTMLDivElement>(null);

  // On narrow screens, bring the selected size's column into view.
  useEffect(() => {
    const wrap = wrapRef.current;
    const header = wrap?.querySelector<HTMLElement>(`thead th.${styles.selectedCol}`);
    const sticky = wrap?.querySelector<HTMLElement>('thead th');
    if (!wrap || !header || !sticky) return;
    const box = wrap.getBoundingClientRect();
    const cell = header.getBoundingClientRect();
    const visibleLeft = box.left + sticky.getBoundingClientRect().width;
    if (cell.left < visibleLeft || cell.right > box.right) {
      wrap.scrollLeft += cell.left - visibleLeft - 8;
    }
  }, [selectedSize]);
  const bySize = (pick: (size: string) => Info<number> | Info<Range> | undefined): Row['cells'] =>
    Object.fromEntries(sizes.map((size) => [size, pick(size) as Info<number | Range> | undefined]));
  const spec = (size: string) => product.sizeSpecs.find((s) => s.size === size);
  const fit = (size: string) => product.fitChart.find((r) => r.size === size);

  const groups: { title: string; rows: Row[] }[] = [
    {
      title: 'Ajustement',
      rows: [
        {
          label: 'Taille du cycliste (guide texte)',
          unit: 'cm',
          cells: bySize((s) => {
            const h = spec(s)?.riderHeight;
            return h && isAvailable(h)
              ? { value: { min: h.value.minCm, max: h.value.maxCm }, source: h.source }
              : h;
          }),
        },
        {
          label: 'Taille du cycliste (schéma)',
          unit: 'cm',
          cells: bySize((s) => fit(s)?.riderHeightCm),
        },
        { label: 'Entrejambe (schéma)', unit: 'cm', cells: bySize((s) => fit(s)?.inseamCm) },
        { label: 'Hauteur de selle', unit: 'mm', cells: bySize((s) => fit(s)?.saddleHeightMm) },
      ],
    },
    {
      title: 'Poste de pilotage et poids',
      rows: [
        { label: 'Largeur du cintre', unit: 'mm', cells: bySize((s) => spec(s)?.handlebarWidthMm) },
        { label: 'Longueur de potence', unit: 'mm', cells: bySize((s) => spec(s)?.stemLengthMm) },
        {
          label: 'Longueur de manivelle',
          unit: 'mm',
          cells: bySize((s) => spec(s)?.crankLengthMm),
        },
        {
          label: 'Longueur de tige de selle',
          unit: 'mm',
          cells: bySize((s) => spec(s)?.seatpostLengthMm),
        },
        { label: 'Poids (environ)', unit: 'kg', cells: bySize((s) => spec(s)?.weightKg) },
      ],
    },
    {
      title: 'Géométrie du cadre',
      rows: product.geometry.map((row) => ({
        label: `${row.label} (${row.code})`,
        unit: row.unit,
        cells: bySize((s) => row.values[s]),
      })),
    },
  ];

  const cell = (size: string, info: Row['cells'][string], unit: string): ReactNode => {
    const selected = size === selectedSize ? styles.selectedCol : undefined;
    if (!info || !isAvailable(info)) {
      return (
        <td key={size} className={`${selected ?? ''} ${styles.missing}`}>
          <span aria-hidden="true">—</span>
          <span className="visually-hidden">non publié</span>
        </td>
      );
    }
    return (
      <td key={size} className={selected}>
        {fmt(info.value, unit)}
      </td>
    );
  };

  return (
    <div className={styles.form}>
      <p className={styles.hint}>
        « — » : non publié dans les données officielles (aucune extrapolation). Sur petit écran,
        faites défiler le tableau horizontalement.
      </p>
      {/* Scrollable region must be reachable with the keyboard (WCAG 2.1.1). */}
      <div
        className={styles.tableWrap}
        ref={wrapRef}
        role="region"
        aria-labelledby={captionId}
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- scrollable region
        tabIndex={0}
      >
        <table className={styles.table}>
          <caption id={captionId} className="visually-hidden">
            Ajustement et géométrie par taille
          </caption>
          <thead>
            <tr>
              <th scope="col">Mesure</th>
              {sizes.map((size) => (
                <th
                  key={size}
                  scope="col"
                  className={size === selectedSize ? styles.selectedCol : undefined}
                >
                  {size}
                  {size === selectedSize && (
                    <span className="visually-hidden"> (sélectionnée)</span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {groups.map((group) =>
              group.rows.length === 0 ? null : (
                <Fragment key={group.title}>
                  <tr className={styles.groupRow}>
                    <th scope="colgroup" colSpan={sizes.length + 1}>
                      {group.title}
                    </th>
                  </tr>
                  {group.rows.map((row) => {
                    const source = firstSource(row);
                    return (
                      <tr key={row.label}>
                        <th scope="row">
                          {row.label}
                          {row.unit !== '°' && <span className={styles.muted}> ({row.unit})</span>}
                          {source && (
                            <SourceBadge source={source} subject={`Source : ${row.label}`} />
                          )}
                        </th>
                        {sizes.map((size) => cell(size, row.cells[size], row.unit))}
                      </tr>
                    );
                  })}
                </Fragment>
              ),
            )}
          </tbody>
        </table>
      </div>
      {isAvailable(product.chartImages.geometry) && (
        <details>
          <summary className={styles.label}>Voir le schéma de géométrie officiel</summary>
          <figure className={styles.figure}>
            <img
              src={imageUrl(product.chartImages.geometry.value, 1200)}
              alt="Schéma officiel de géométrie du GRVL AF avec le tableau des cotes par taille, de XS à XL."
              width={1200}
              height={1200}
              loading="lazy"
            />
            <figcaption>
              Image officielle du jeu de données ; les cotes du tableau ci-dessus en sont
              transcrites.
            </figcaption>
          </figure>
        </details>
      )}
    </div>
  );
}
