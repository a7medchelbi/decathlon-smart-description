import { unavailable, type Fact, type Unavailable } from '../../types/fact.ts';
import type { ClimateImpact, TextileProduct } from '../../types/product.ts';
import type { RawProduct } from '../../types/raw.ts';
import { parseFrenchNumber } from '../parsers/text.ts';
import { buildBase, type NormalizeContext } from './common.ts';

function buildClimateImpact(ctx: NormalizeContext, raw: RawProduct): ClimateImpact | Unavailable {
  const impact = raw.climateImpactKgCO2e;
  if (!impact) return unavailable('Impact climat non fourni pour ce produit.');

  const read = (key: keyof typeof impact): Fact<number> | undefined => {
    const value = parseFrenchNumber(impact[key]);
    return value === undefined ? undefined : ctx.fact(value, `climateImpactKgCO2e.${key}`);
  };
  const [totalKg, productionKg, transportKg, useKg, endOfLifeKg] = (
    ['total', 'production', 'transport', 'use', 'endOfLife'] as const
  ).map(read);
  if (!totalKg || !productionKg || !transportKg || !useKg || !endOfLifeKg) {
    return unavailable('Impact climat illisible dans le jeu de données.');
  }

  if (productionKg.value === 0) {
    ctx.notices.push({
      field: 'climateImpactKgCO2e.production',
      message:
        'La phase « production » vaut 0 kg CO₂e dans le jeu de données : valeur affichée telle quelle, à interpréter avec prudence.',
      source: productionKg.source,
    });
  }
  return { totalKg, productionKg, transportKg, useKg, endOfLifeKg };
}

export function normalizeTextile(ctx: NormalizeContext, raw: RawProduct): TextileProduct {
  const base = buildBase(ctx, raw);
  return { ...base, kind: 'textile', climateImpact: buildClimateImpact(ctx, raw) };
}
