import { formatNumber } from '../../services/format.ts';
import type { BikeProduct } from '../../types/product.ts';
import { SourceBadge } from '../ui/SourceBadge.tsx';
import styles from './StackReachPlot.module.css';

interface StackReachPlotProps {
  product: BikeProduct;
  selectedSize: string | null;
  onSelectSize: (size: string) => void;
}

const W = 520;
const H = 340;
const PAD = { left: 56, right: 24, top: 44, bottom: 44 };

/**
 * Stack / reach map: the two official numbers that describe how long and how
 * high the riding position is, per size (transcribed geometry chart). Only
 * those two values are drawn; no frame shape is invented.
 */
export function StackReachPlot({ product, selectedSize, onSelectSize }: StackReachPlotProps) {
  const stack = product.geometry.find((row) => row.code === 'S');
  const reach = product.geometry.find((row) => row.code === 'R');
  if (!stack || !reach) return null;

  const points = product.fitChart
    .map((r) => r.size)
    .flatMap((size) => {
      const s = stack.values[size];
      const r = reach.values[size];
      return s && r ? [{ size, stack: s.value, reach: r.value }] : [];
    });
  if (points.length < 2) return null;

  const xs = points.map((p) => p.reach);
  const ys = points.map((p) => p.stack);
  const x0 = Math.floor((Math.min(...xs) - 6) / 10) * 10;
  const x1 = Math.ceil((Math.max(...xs) + 6) / 10) * 10;
  const y0 = Math.floor((Math.min(...ys) - 15) / 20) * 20;
  const y1 = Math.ceil((Math.max(...ys) + 15) / 20) * 20;
  const px = (v: number) => PAD.left + ((v - x0) / (x1 - x0)) * (W - PAD.left - PAD.right);
  const py = (v: number) => H - PAD.bottom - ((v - y0) / (y1 - y0)) * (H - PAD.top - PAD.bottom);
  const xTicks = Array.from({ length: (x1 - x0) / 10 + 1 }, (_, i) => x0 + i * 10);
  const yTicks = Array.from({ length: (y1 - y0) / 20 + 1 }, (_, i) => y0 + i * 20);
  const selected = points.find((p) => p.size === selectedSize);
  const source = stack.values[points[0]?.size ?? '']?.source;

  return (
    <div className={styles.plot}>
      <div className={styles.header}>
        <p className={styles.kicker}>Carte stack / reach</p>
        <p className={styles.explain}>
          Plus le <strong>stack</strong> est haut, plus la position est relevée ; plus le{' '}
          <strong>reach</strong> est long, plus elle est allongée.
          {source && <SourceBadge source={source} subject="Source de la géométrie" />}
        </p>
      </div>

      <svg
        className={styles.svg}
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`Stack et reach par taille : ${points
          .map((p) => `${p.size} ${p.stack} et ${p.reach} mm`)
          .join(', ')}.`}
      >
        {yTicks.map((t) => (
          <g key={`y${t}`}>
            <line className={styles.grid} x1={PAD.left} x2={W - PAD.right} y1={py(t)} y2={py(t)} />
            <text className={styles.tick} x={PAD.left - 8} y={py(t) + 4} textAnchor="end">
              {t}
            </text>
          </g>
        ))}
        {xTicks.map((t) => (
          <g key={`x${t}`}>
            <line className={styles.grid} x1={px(t)} x2={px(t)} y1={PAD.top} y2={H - PAD.bottom} />
            <text className={styles.tick} x={px(t)} y={H - PAD.bottom + 18} textAnchor="middle">
              {t}
            </text>
          </g>
        ))}
        <text className={styles.axis} x={W - PAD.right} y={H - 6} textAnchor="end">
          Reach (mm) →
        </text>
        <text className={styles.axis} x={12} y={PAD.top - 8}>
          ↑ Stack (mm)
        </text>

        <polyline
          className={styles.trend}
          points={points.map((p) => `${px(p.reach)},${py(p.stack)}`).join(' ')}
        />
        {selected && (
          <g className={styles.cross}>
            <line
              x1={PAD.left}
              x2={px(selected.reach)}
              y1={py(selected.stack)}
              y2={py(selected.stack)}
            />
            <line
              x1={px(selected.reach)}
              x2={px(selected.reach)}
              y1={py(selected.stack)}
              y2={H - PAD.bottom}
            />
          </g>
        )}
        {points.map((p) => (
          <g
            key={p.size}
            className={styles.point}
            data-selected={p.size === selectedSize || undefined}
            transform={`translate(${px(p.reach)} ${py(p.stack)})`}
          >
            <circle className={styles.halo} r={16} />
            <circle className={styles.dot} r={6} />
            <text className={styles.label} x={12} y={-10}>
              {p.size}
            </text>
          </g>
        ))}
      </svg>

      <div className={styles.sizes} role="group" aria-label="Choisir une taille sur la carte">
        {points.map((p) => (
          <button
            key={p.size}
            type="button"
            className={styles.size}
            aria-pressed={p.size === selectedSize}
            onClick={() => onSelectSize(p.size)}
          >
            <span className={styles.sizeName}>{p.size}</span>
            <span className={styles.sizeValues}>
              {formatNumber(p.stack)} / {formatNumber(p.reach)} mm
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
