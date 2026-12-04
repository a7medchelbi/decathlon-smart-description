import type { ProductKind } from '../../types/product.ts';
import { Particles } from './Particles.tsx';

/** Deterministic ridge line (sum of sines) for the bike terrain layers. */
function ridge(seed: number, base: number, amplitude: number): string {
  const points: string[] = [];
  for (let x = 0; x <= 1600; x += 20) {
    const t = x / 1600;
    const y =
      base -
      amplitude *
        (0.55 * Math.sin(t * 6.1 + seed) +
          0.3 * Math.sin(t * 13.7 + seed * 2.1) +
          0.15 * Math.sin(t * 31.3 + seed * 0.7));
    points.push(`${x},${y.toFixed(1)}`);
  }
  return `M0,600 L${points.join(' L')} L1600,600 Z`;
}

const RIDGES = [
  { d: ridge(1.3, 330, 70), depth: 0.2, className: 'scene__ridge scene__ridge--far' },
  { d: ridge(4.1, 400, 60), depth: 0.45, className: 'scene__ridge scene__ridge--mid' },
  { d: ridge(2.7, 470, 45), depth: 0.8, className: 'scene__ridge scene__ridge--near' },
];

/**
 * Fixed, decorative 3D environment behind the page: atmospheric light,
 * perspective floor, product-specific decor and particles. aria-hidden:
 * it carries no information.
 */
export function Environment({ kind, effects }: { kind: ProductKind; effects: boolean }) {
  return (
    <div className={`scene scene--${kind}`} aria-hidden="true">
      <div className="scene__sky" />
      {kind === 'bike' ? (
        <svg
          className="scene__terrain"
          viewBox="0 0 1600 600"
          preserveAspectRatio="xMidYMax slice"
          focusable="false"
        >
          <defs>
            <linearGradient id="ridge-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" style={{ stopColor: 'rgb(var(--glow-1))', stopOpacity: 0.16 }} />
              <stop offset="0.35" stopColor="#0d1116" stopOpacity="0.9" />
              <stop offset="1" stopColor="#08090b" stopOpacity="1" />
            </linearGradient>
          </defs>
          {RIDGES.map((r) => (
            <g key={r.className} className={r.className} style={{ ['--depth' as string]: r.depth }}>
              <path d={r.d} fill="url(#ridge-fill)" />
            </g>
          ))}
          <line className="scene__horizon" x1="0" x2="1600" y1="300" y2="300" />
        </svg>
      ) : (
        <div className="scene__lab">
          <div className="scene__beam scene__beam--a" />
          <div className="scene__beam scene__beam--b" />
          <div className="scene__rings">
            <span />
            <span />
            <span />
          </div>
          <div className="scene__weave" />
        </div>
      )}
      <div className="scene__floor" />
      {effects && <Particles count={kind === 'bike' ? 60 : 80} />}
      <div className="scene__vignette" />
    </div>
  );
}
