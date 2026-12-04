import type { Fact } from '../../types/fact.ts';

export interface Material {
  readonly name: string;
  readonly percent: number;
}

/**
 * Reads the percentages written in the official composition text, e.g.
 * "Chaussettes: 79.0% Coton, 1.0% Élasthanne". Returns [] when the text does
 * not add up to 100 % (no guessing).
 */
export function parseComposition(composition: Fact<string>): Material[] {
  const materials = [
    ...composition.value.matchAll(/(\d+(?:[.,]\d+)?)\s*%\s*([\p{L}][\p{L}\s-]*)/gu),
  ].map((m) => ({ name: (m[2] ?? '').trim(), percent: Number((m[1] ?? '0').replace(',', '.')) }));
  const total = materials.reduce((sum, m) => sum + m.percent, 0);
  if (materials.length === 0 || Math.abs(total - 100) > 0.5) return [];
  return materials.sort((a, b) => b.percent - a.percent);
}
