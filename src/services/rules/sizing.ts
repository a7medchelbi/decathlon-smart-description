import { isAvailable } from '../../types/fact.ts';
import type { BikeProduct } from '../../types/product.ts';

export interface RangeEntry {
  readonly size: string;
  readonly min: number;
  readonly max: number;
}

/**
 * Sizes whose published range contains `value` (inclusive). When the value
 * falls in a gap between two consecutive ranges, both neighbours are returned.
 */
export function sizesForValue(ranges: readonly RangeEntry[], value: number): string[] {
  const inside = ranges.filter((r) => value >= r.min && value <= r.max).map((r) => r.size);
  if (inside.length > 0) return inside;
  for (let i = 0; i < ranges.length - 1; i++) {
    const current = ranges[i];
    const next = ranges[i + 1];
    if (current && next && value > current.max && value < next.min)
      return [current.size, next.size];
  }
  return [];
}

export type AdviceSource = 'texte' | 'schéma' | 'entrejambe';

export interface SourceSuggestion {
  readonly source: AdviceSource;
  /** Every size the source allows for the measurement. */
  readonly sizes: readonly string[];
  /** Size kept for this source: the smaller one when two match (official advice). */
  readonly pick: string;
}

export type BikeSizeAdvice =
  | { readonly status: 'invalid'; readonly message: string }
  | { readonly status: 'out-of-range'; readonly message: string }
  | {
      readonly status: 'ok';
      readonly recommended: string;
      readonly agreement: boolean;
      readonly suggestions: readonly SourceSuggestion[];
    };

export const HEIGHT_LIMITS = { min: 100, max: 230 } as const;
export const INSEAM_LIMITS = { min: 50, max: 120 } as const;

function suggestion(
  source: AdviceSource,
  ranges: RangeEntry[],
  value: number,
  order: string[],
): SourceSuggestion | undefined {
  const sizes = sizesForValue(ranges, value);
  const pick = [...sizes].sort((a, b) => order.indexOf(a) - order.indexOf(b))[0];
  return pick ? { source, sizes, pick } : undefined;
}

/**
 * Bike size advice from the official sources only: the text size guide, the
 * official fit chart (height) and, if given, the inseam ranges of that chart.
 * No extrapolation outside published ranges.
 */
export function adviseBikeSize(
  product: BikeProduct,
  heightCm: number,
  inseamCm?: number,
): BikeSizeAdvice {
  if (!Number.isFinite(heightCm) || heightCm < HEIGHT_LIMITS.min || heightCm > HEIGHT_LIMITS.max) {
    return {
      status: 'invalid',
      message: `Indiquez une taille entre ${HEIGHT_LIMITS.min} et ${HEIGHT_LIMITS.max} cm.`,
    };
  }
  if (
    inseamCm !== undefined &&
    (!Number.isFinite(inseamCm) || inseamCm < INSEAM_LIMITS.min || inseamCm > INSEAM_LIMITS.max)
  ) {
    return {
      status: 'invalid',
      message: `Indiquez un entrejambe entre ${INSEAM_LIMITS.min} et ${INSEAM_LIMITS.max} cm, ou laissez le champ vide.`,
    };
  }

  const order = product.sizeSpecs.map((s) => s.size);
  const textRanges = product.sizeSpecs.flatMap((s) =>
    isAvailable(s.riderHeight)
      ? [{ size: s.size, min: s.riderHeight.value.minCm, max: s.riderHeight.value.maxCm }]
      : [],
  );
  const chartRanges = product.fitChart.map((r) => ({
    size: r.size,
    min: r.riderHeightCm.value.min,
    max: r.riderHeightCm.value.max,
  }));
  const inseamRanges = product.fitChart.map((r) => ({
    size: r.size,
    min: r.inseamCm.value.min,
    max: r.inseamCm.value.max,
  }));

  const suggestions = [
    suggestion('texte', textRanges, heightCm, order),
    suggestion('schéma', chartRanges, heightCm, order),
    inseamCm === undefined ? undefined : suggestion('entrejambe', inseamRanges, inseamCm, order),
  ].filter((s): s is SourceSuggestion => s !== undefined);

  const recommended = suggestions
    .map((s) => s.pick)
    .sort((a, b) => order.indexOf(a) - order.indexOf(b))[0];
  if (!recommended) {
    const all = [...textRanges, ...chartRanges];
    const min = Math.min(...all.map((r) => r.min));
    const max = Math.max(...all.map((r) => r.max));
    return {
      status: 'out-of-range',
      message: `Votre mesure est en dehors des guides publiés (${min} à ${max} cm). Nous ne faisons aucune extrapolation : un essai en magasin est recommandé.`,
    };
  }
  return {
    status: 'ok',
    recommended,
    agreement: suggestions.every((s) => s.pick === recommended),
    suggestions,
  };
}

export type SockSizeAdvice =
  | { readonly status: 'invalid' | 'out-of-range'; readonly message: string }
  | { readonly status: 'ok'; readonly sizes: readonly string[] };

/** Parses a sock size label such as "35/38" into a shoe size range. */
export function parseShoeRange(label: string): RangeEntry | undefined {
  const match = /^(\d{2})\s*\/\s*(\d{2})$/.exec(label.trim());
  if (!match) return undefined;
  const min = Number(match[1]);
  const max = Number(match[2]);
  return min < max ? { size: label, min, max } : undefined;
}

/** Sock size(s) for an EU shoe size, from the size labels of the dataset. */
export function adviseSockSize(sizeLabels: readonly string[], shoeSize: number): SockSizeAdvice {
  if (!Number.isFinite(shoeSize) || shoeSize < 15 || shoeSize > 60) {
    return { status: 'invalid', message: 'Indiquez une pointure européenne (par exemple 42).' };
  }
  const ranges = sizeLabels
    .map(parseShoeRange)
    .filter((r): r is RangeEntry => r !== undefined)
    .sort((a, b) => a.min - b.min);
  const sizes = sizesForValue(ranges, shoeSize);
  if (sizes.length === 0) {
    const min = ranges[0]?.min;
    const max = ranges.at(-1)?.max;
    return {
      status: 'out-of-range',
      message: `Cette pointure n’est pas couverte : les tailles proposées vont du ${min} au ${max}.`,
    };
  }
  return { status: 'ok', sizes };
}
