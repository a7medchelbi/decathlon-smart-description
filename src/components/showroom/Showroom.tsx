import { lazy, Suspense, useEffect, useId, useState, type CSSProperties } from 'react';
import { usePreferences } from '../../hooks/usePreferences.ts';
import { useEffectsEnabled } from '../../hooks/useSceneMotion.ts';
import { capitalize } from '../../services/format.ts';
import { imageUrl } from '../../services/media.ts';
import { parseComposition } from '../../services/rules/composition.ts';
import { isAvailable } from '../../types/fact.ts';
import type { Benefit, ColorVariant, Product } from '../../types/product.ts';
import { SourceBadge } from '../ui/SourceBadge.tsx';
import { Loupe } from './Loupe.tsx';
import { MODELS } from './models.ts';
import { STAGE } from './stageConfig.ts';
import styles from './Showroom.module.css';

interface ShowroomProps {
  product: Product;
  variant: ColorVariant;
}

type Mode = 'analyse' | 'studio' | 'loupe' | 'model';

const ModelViewer = lazy(() => import('./ModelViewer.tsx'));

interface ResolvedSpot {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly benefit: Benefit;
}

const vars = (values: Record<string, string | number>) => values as CSSProperties;

/**
 * The product as the hero of a virtual lab: the official photo is staged in a
 * pool of light, wrapped by orbital rings that pass in front of and behind it
 * (real CSS 3D), with a floor reflection, a scanning beam and numbered markers.
 * It stays an official photo: nothing here pretends to be a rotatable 3D model.
 * Remount with `key` when the colour changes.
 */
export function Showroom({ product, variant }: ShowroomProps) {
  const effects = useEffectsEnabled(usePreferences().effects);
  const stage = STAGE[product.id];
  const images = variant.images;
  const [shot, setShot] = useState(0);
  const [mode, setMode] = useState<Mode>('analyse');
  const [open, setOpen] = useState<string | null>(null);
  const panelId = useId();
  const current = images[shot] ?? images[0];
  const model = MODELS[product.id];
  const modes: (readonly [Mode, string])[] = [
    ['analyse', 'Analyse'],
    ['studio', 'Studio'],
    ['loupe', 'Loupe'],
    ...(model ? ([['model', '3D (IA)']] as const) : []),
  ];

  const spots: ResolvedSpot[] = stage.hotspots.flatMap((spot, i) => {
    const benefit = product.benefits.find((b) => spot.match.test(b.label.value));
    return benefit ? [{ id: `spot-${i}`, x: spot.x, y: spot.y, benefit }] : [];
  });
  const showSpots = mode === 'analyse' && shot === 0;
  const openSpot = showSpots ? spots.find((s) => s.id === open) : undefined;

  const readouts = stage.readouts.flatMap((pattern) => {
    const attribute = product.attributes.find((a) => pattern.test(a.label));
    const first = attribute?.values[0];
    return attribute && first
      ? [
          {
            label: capitalize(attribute.label),
            value: attribute.values.map((v) => v.value).join(', '),
            source: first.source,
          },
        ]
      : [];
  });
  const materials =
    product.kind === 'textile' && isAvailable(variant.composition)
      ? parseComposition(variant.composition)
      : [];

  useEffect(() => {
    if (!openSpot) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(null);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [openSpot]);

  if (!current) {
    return <div className={styles.empty}>Aucune image fournie pour cette couleur.</div>;
  }

  const src = imageUrl(current.value, 1000);
  const donut = materials
    .map((m, j) => {
      const from = materials.slice(0, j).reduce((sum, x) => sum + x.percent, 0);
      return `var(--mat-${j}) ${from}% ${from + m.percent}%`;
    })
    .join(', ');

  return (
    <figure className={styles.showroom} data-kind={product.kind} data-mode={mode}>
      <div className={styles.viewport}>
        {mode === 'loupe' && (
          <Loupe
            src={imageUrl(current.value, 2000)}
            placeholder={src}
            alt={`${variant.label.value} — vue officielle ${shot + 1}, agrandie`}
          />
        )}
        {mode === 'model' && model && (
          <Suspense fallback={<p className={styles.viewerState}>Chargement du modèle 3D…</p>}>
            <ModelViewer
              model={model}
              animate={effects}
              label={`Modèle 3D approximatif de ${product.name.value}, généré par IA à partir des photos officielles`}
            />
            <p className={styles.modelNotice}>
              Modèle 3D généré par IA ({model.generator}) à partir des photos officielles —
              approximatif : les faces cachées sont reconstruites. La photo officielle fait foi.
            </p>
          </Suspense>
        )}
        <div className={styles.rig} hidden={mode === 'loupe' || mode === 'model'}>
          <div className={styles.halo} aria-hidden="true" />
          <div className={styles.platform} aria-hidden="true" />
          <div className={`${styles.ring} ${styles.ringA}`} aria-hidden="true" />
          <div className={`${styles.ring} ${styles.ringB}`} aria-hidden="true" />
          <div className={`${styles.ring} ${styles.ringC}`} aria-hidden="true" />

          <div
            key={current.value}
            className={styles.specimen}
            style={vars({ '--mask': stage.mask, '--ground': stage.ground })}
          >
            <img
              className={styles.photo}
              src={src}
              alt={`${variant.label.value} — vue officielle ${shot + 1} sur ${images.length}`}
              width={1000}
              height={1000}
              fetchPriority="high"
              draggable={false}
            />
            {shot === 0 && (
              <img
                className={styles.reflection}
                src={src}
                alt=""
                aria-hidden="true"
                width={1000}
                height={1000}
                draggable={false}
              />
            )}
            <div className={styles.scan} aria-hidden="true" />

            {showSpots &&
              spots.map((spot, i) => (
                <button
                  key={spot.id}
                  type="button"
                  className={styles.hotspot}
                  style={vars({ '--x': `${spot.x}%`, '--y': `${spot.y}%`, '--i': i })}
                  aria-expanded={open === spot.id}
                  aria-controls={panelId}
                  aria-label={`Point ${i + 1} : ${spot.benefit.label.value}`}
                  onClick={() => setOpen(open === spot.id ? null : spot.id)}
                >
                  <span aria-hidden="true">{i + 1}</span>
                </button>
              ))}
          </div>
        </div>

        {readouts.length > 0 && (mode === 'analyse' || mode === 'studio') && (
          <ul className={styles.readouts} aria-label="Repères techniques">
            {readouts.map((r, i) => (
              <li key={r.label} className={styles.readout} style={vars({ '--i': i })}>
                <span className={styles.readoutLabel}>{r.label}</span>
                <span className={styles.readoutValue}>
                  {r.value}
                  <SourceBadge source={r.source} subject={`Source : ${r.label}`} />
                </span>
              </li>
            ))}
            {materials.length > 0 && isAvailable(variant.composition) && (
              <li
                className={`${styles.readout} ${styles.material}`}
                style={vars({ '--i': readouts.length })}
              >
                <span className={styles.readoutLabel}>Composition</span>
                <span className={styles.donutRow}>
                  <span
                    className={styles.donut}
                    aria-hidden="true"
                    style={{ background: `conic-gradient(${donut})` }}
                  />
                  <span className={styles.materials}>
                    {materials.map((m, j) => (
                      <span key={m.name} style={vars({ '--swatch': `var(--mat-${j})` })}>
                        {m.percent.toLocaleString('fr-FR')} % {m.name.toLowerCase()}
                      </span>
                    ))}
                  </span>
                  <SourceBadge
                    source={variant.composition.source}
                    subject="Source de la composition"
                  />
                </span>
              </li>
            )}
          </ul>
        )}
      </div>

      <div className={styles.controls}>
        <fieldset className={styles.modes}>
          <legend className="visually-hidden">Mode d’affichage du produit</legend>
          {modes.map(([value, label]) => (
            <label key={value} className={styles.mode}>
              <input
                type="radio"
                name={`${panelId}-mode`}
                checked={mode === value}
                onChange={() => setMode(value)}
              />
              <span>{label}</span>
            </label>
          ))}
        </fieldset>

        {images.length > 1 && (
          <ul className={styles.shots} aria-label="Photos officielles">
            {images.map((image, i) => (
              <li key={image.value} style={vars({ '--o': Math.max(-3, Math.min(3, i - shot)) })}>
                <button
                  type="button"
                  className={styles.shot}
                  aria-label={`Afficher la photo ${i + 1}`}
                  aria-pressed={i === shot}
                  onClick={() => {
                    setShot(i);
                    setOpen(null);
                  }}
                >
                  <img
                    src={imageUrl(image.value, 160)}
                    alt=""
                    width={160}
                    height={160}
                    loading="lazy"
                  />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div
        id={panelId}
        className={styles.panel}
        hidden={!openSpot}
        data-side={openSpot && openSpot.x > 50 ? 'left' : 'right'}
        aria-live="polite"
      >
        {openSpot && (
          <>
            <p className={styles.panelKicker}>Point {spots.indexOf(openSpot) + 1} · analyse</p>
            <p className={styles.panelTitle}>{capitalize(openSpot.benefit.label.value)}</p>
            <p className={styles.panelText}>
              {openSpot.benefit.text.value}
              <SourceBadge
                source={openSpot.benefit.text.source}
                subject="Source de ce point fort"
              />
            </p>
            <button type="button" className={styles.panelClose} onClick={() => setOpen(null)}>
              Fermer
            </button>
          </>
        )}
      </div>

      <figcaption className={styles.caption}>
        {mode === 'loupe'
          ? `Photo officielle ${shot + 1}/${images.length} en pleine résolution, agrandie.`
          : mode === 'model'
            ? 'Modèle approximatif généré par IA. Glissez pour tourner, pincez ou faites défiler pour zoomer.'
            : `Photo officielle ${shot + 1}/${images.length} mise en scène dans le laboratoire — ce n’est pas un modèle 3D.`}
        {showSpots && spots.length > 0 && ' Touchez un repère numéroté pour l’analyser.'}
      </figcaption>
    </figure>
  );
}
