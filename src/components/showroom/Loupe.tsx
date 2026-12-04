import { useState, type CSSProperties, type PointerEvent } from 'react';
import styles from './Showroom.module.css';

const ZOOMS = [2, 3, 4] as const;
const clamp = (value: number) => Math.min(100, Math.max(0, value));

interface LoupeProps {
  src: string;
  /** Lower-resolution copy shown while the full image loads. */
  placeholder: string;
  alt: string;
}

/**
 * Close-up on the full-resolution official photo: knit and reinforcements
 * for the socks, components for the bike. Mouse: follow the pointer. Touch:
 * tap a point. Keyboard: the direction buttons. Pure magnification.
 */
export function Loupe({ src, placeholder, alt }: LoupeProps) {
  const [origin, setOrigin] = useState({ x: 50, y: 50 });
  const [zoom, setZoom] = useState<(typeof ZOOMS)[number]>(3);

  const aim = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    setOrigin({
      x: clamp(((event.clientX - box.left) / box.width) * 100),
      y: clamp(((event.clientY - box.top) / box.height) * 100),
    });
  };

  const nudge = (dx: number, dy: number) =>
    setOrigin((o) => ({ x: clamp(o.x + dx), y: clamp(o.y + dy) }));

  return (
    <div className={styles.loupe}>
      <div
        className={styles.loupeFrame}
        style={
          {
            '--ox': `${origin.x}%`,
            '--oy': `${origin.y}%`,
            '--z': zoom,
            '--placeholder': `url("${placeholder}")`,
          } as CSSProperties
        }
        onPointerMove={(e) => {
          if (e.pointerType === 'mouse') aim(e);
        }}
        onPointerDown={aim}
      >
        <img src={src} alt={alt} width={2000} height={2000} draggable={false} />
        <span className={styles.loupeReticle} aria-hidden="true" />
      </div>
      <div className={styles.zooms}>
        <div className={styles.pad} role="group" aria-label="Déplacer la loupe">
          {(
            [
              ['←', 'vers la gauche', -10, 0],
              ['↑', 'vers le haut', 0, -10],
              ['↓', 'vers le bas', 0, 10],
              ['→', 'vers la droite', 10, 0],
            ] as const
          ).map(([arrow, label, dx, dy]) => (
            <button
              key={label}
              type="button"
              className={styles.zoom}
              aria-label={`Déplacer la loupe ${label}`}
              onClick={() => nudge(dx, dy)}
            >
              {arrow}
            </button>
          ))}
        </div>
        <div className={styles.pad} role="group" aria-label="Grossissement">
          {ZOOMS.map((z) => (
            <button
              key={z}
              type="button"
              className={styles.zoom}
              aria-pressed={z === zoom}
              onClick={() => setZoom(z)}
            >
              ×{z}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
