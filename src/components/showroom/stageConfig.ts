import type { ProductId } from '../../types/product.ts';

/**
 * Art direction for the official studio photos. These values describe how a
 * photo is staged (light-pool mask, ground line for the reflection) and where
 * a numbered marker sits on the first official photo. They are visual
 * annotations, not product data: each marker only shows a dataset "benefit",
 * matched by its label, and is hidden if no benefit matches.
 */
export interface Hotspot {
  /** Matched against the dataset benefit label. */
  readonly match: RegExp;
  /** Position on the first official photo, in % of its width / height. */
  readonly x: number;
  readonly y: number;
}

export interface StageConfig {
  /** Light-pool ellipse (CSS radial-gradient size and position). */
  readonly mask: string;
  /** Vertical position (0–1) where the product touches the ground in photo 1. */
  readonly ground: number;
  readonly hotspots: readonly Hotspot[];
  /** Dataset attribute labels shown as floating read-outs around the product. */
  readonly readouts: readonly RegExp[];
}

export const STAGE: Readonly<Record<ProductId, StageConfig>> = {
  chaussettes: {
    mask: 'ellipse 64% 54% at 50% 50%',
    ground: 0.75,
    hotspots: [
      { match: /frottement/i, x: 15, y: 64 }, // heel: reinforced zone (attribute "zones renforcées")
      { match: /irritation/i, x: 65, y: 73 }, // toe: reinforced terry zone
      { match: /maintien/i, x: 47, y: 38 }, // ribbed leg of the high cuff
    ],
    readouts: [/matière principale/i, /conditionnement/i, /hauteur de la chaussette/i],
  },
  velo: {
    mask: 'ellipse 62% 44% at 50% 56%',
    ground: 0.8,
    hotspots: [
      { match: /vitesses/i, x: 44, y: 65 }, // chainring / drivetrain
      { match: /freinage/i, x: 75, y: 62 }, // front disc brake
      { match: /rendement/i, x: 88, y: 66 }, // front tyre
      { match: /légèreté/i, x: 50, y: 41 }, // top tube (frame)
    ],
    readouts: [/nombre de vitesse/i, /type de freins/i, /charge maximale/i, /matière du cadre/i],
  },
};
