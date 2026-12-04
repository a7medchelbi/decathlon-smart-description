import {
  isAvailable,
  unavailable,
  type DataConflict,
  type Fact,
  type Info,
} from '../../types/fact.ts';
import type {
  AccessoryReference,
  BikeProduct,
  BikeSizeSpec,
  SizeRange,
} from '../../types/product.ts';
import type { RawProduct } from '../../types/raw.ts';
import {
  extractHeightRanges,
  extractNumber,
  extractSizeValues,
  findProductReferences,
  findSentence,
} from '../parsers/text.ts';
import { buildCharts, heightRangeConflict } from './bikeCharts.ts';
import { buildBase, optionalText, type NormalizeContext } from './common.ts';

interface Section {
  text: string;
  path: string;
}

function findSection(raw: RawProduct, title: RegExp): Section | undefined {
  const index = raw.functionalities.findIndex((f) => title.test(f.functionalityTitle));
  const section = raw.functionalities[index];
  return section
    ? { text: section.functionalityValue, path: `functionalities[${index}].functionalityValue` }
    : undefined;
}

/** Size → value map from a section, wrapped as facts pointing at that section. */
function sizeValues(
  ctx: NormalizeContext,
  section: Section | undefined,
  anchor: RegExp,
  unit: string,
  note?: string,
): Map<string, Fact<number>> {
  const result = new Map<string, Fact<number>>();
  if (!section) return result;
  for (const [size, value] of extractSizeValues(section.text, anchor, unit)) {
    result.set(size, ctx.fact(value, section.path, note));
  }
  return result;
}

function pick<T>(map: Map<string, Fact<T>>, size: string, reason: string): Info<T> {
  return map.get(size) ?? unavailable(reason);
}

function buildSizeSpecs(ctx: NormalizeContext, raw: RawProduct, sizes: string[]): BikeSizeSpec[] {
  const sizeGuide = findSection(raw, /CHOISIR LA TAILLE/i);
  const heights = new Map<string, Fact<SizeRange>>();
  if (sizeGuide) {
    for (const [size, range] of extractHeightRanges(sizeGuide.text)) {
      heights.set(size, ctx.fact(range, sizeGuide.path));
    }
  }

  const cockpit = findSection(raw, /POSTE DE PILOTAGE/i);
  const drivetrain = findSection(raw, /TRANSMISSION/i);
  const position = findSection(raw, /^POSITION/i);
  const weights = findSection(raw, /POIDS DU VELO/i);

  const handlebar = sizeValues(ctx, cockpit, /Largeur du cintre/i, 'mm');
  const stem = sizeValues(ctx, cockpit, /Longueur de potence/i, 'mm');
  const crank = sizeValues(ctx, drivetrain, /Longueur de manivelle/i, 'mm');
  const seatpost = sizeValues(ctx, position, /Tige de selle[\s\S]*?Hauteur/i, 'mm');
  const weight = sizeValues(ctx, weights, /approximativement/i, 'kg', 'environ');

  return sizes.map((size) => {
    const missing = `Non publié pour la taille ${size} dans le jeu de données.`;
    if (!heights.has(size)) {
      const maxPublished = Math.max(...[...heights.values()].map((h) => h.value.maxCm));
      ctx.notices.push({
        field: `taille ${size}`,
        message: `La taille ${size} est vendue mais aucune plage de taille de cycliste n’est publiée (le guide s’arrête à ${maxPublished} cm). Aucune extrapolation n’est faite.`,
        ...(sizeGuide ? { source: ctx.src(sizeGuide.path) } : {}),
      });
    }
    return {
      size,
      riderHeight: pick(heights, size, missing),
      handlebarWidthMm: pick(handlebar, size, missing),
      stemLengthMm: pick(stem, size, missing),
      crankLengthMm: pick(crank, size, missing),
      seatpostLengthMm: pick(seatpost, size, missing),
      weightKg: pick(weight, size, missing),
    };
  });
}

/** Lists every weight value found so the conflict stays visible. */
function buildWeightConflict(
  ctx: NormalizeContext,
  raw: RawProduct,
  specs: BikeSizeSpec[],
): DataConflict | undefined {
  const candidates: Fact<string>[] = [];
  raw.structurationValues.forEach((entry, i) => {
    if (/^poids/i.test(entry.structurationTypeLabel)) {
      candidates.push(
        ctx.fact(
          `${entry.structurationValueLabel} (caractéristique « ${entry.structurationTypeLabel} »)`,
          `structurationValues[${i}].structurationValueLabel`,
        ),
      );
    }
  });
  raw.productBenefits.forEach((benefit, i) => {
    const sentence = findSentence(
      benefit.productBenefitValue.replaceAll(' - ', '\n'),
      /Poids du vélo/i,
    );
    if (sentence) {
      candidates.push(
        ctx.fact(`${sentence} (avantage produit)`, `productBenefits[${i}].productBenefitValue`),
      );
    }
  });
  if (raw.communicationWeight) {
    candidates.push(
      ctx.fact(`${raw.communicationWeight} (poids communiqué)`, 'communicationWeight'),
    );
  }
  const perSize = specs.flatMap((spec) => (isAvailable(spec.weightKg) ? [spec.weightKg] : []));
  const firstPerSize = perSize[0];
  if (firstPerSize) {
    const listing = specs
      .flatMap((spec) =>
        isAvailable(spec.weightKg) ? [`${spec.size} ${spec.weightKg.value} kg`] : [],
      )
      .join(', ');
    candidates.push({
      value: `${listing} (tableau par taille, « approximativement »)`,
      source: firstPerSize.source,
    });
  }
  if (candidates.length < 2) return undefined;
  return {
    field: 'poids du vélo',
    candidates,
    resolution:
      'Affichage du poids approximatif de la taille choisie (tableau par taille). Les autres valeurs restent visibles en mode transparence ; aucune moyenne n’est calculée.',
  };
}

function buildMaxLoad(
  ctx: NormalizeContext,
  raw: RawProduct,
  conflicts: DataConflict[],
): Info<number> {
  const index = raw.structurationValues.findIndex((s) =>
    /charge maximale/i.test(s.structurationTypeLabel),
  );
  const entry = raw.structurationValues[index];
  const structured = entry
    ? extractNumber(entry.structurationValueLabel, /(\d+(?:[.,]\d+)?)\s*kg/i)
    : undefined;
  const restriction = raw.usageRestriction
    ? extractNumber(raw.usageRestriction, /(\d+(?:[.,]\d+)?)\s*kg/i)
    : undefined;

  const structuredPath = `structurationValues[${index}].structurationValueLabel`;

  if (structured !== undefined && restriction !== undefined && structured !== restriction) {
    conflicts.push({
      field: 'charge maximale',
      candidates: [
        ctx.fact(`${structured} kg`, structuredPath),
        ctx.fact(`${restriction} kg`, 'usageRestriction'),
      ],
      resolution: 'Valeur la plus prudente (la plus basse) retenue pour les calculs.',
    });
    return structured < restriction
      ? ctx.fact(structured, structuredPath)
      : ctx.fact(restriction, 'usageRestriction');
  }
  if (structured !== undefined) return ctx.fact(structured, structuredPath);
  if (restriction !== undefined) return ctx.fact(restriction, 'usageRestriction');
  return unavailable('Charge maximale non fournie.');
}

function buildRange(
  ctx: NormalizeContext,
  section: Section | undefined,
  minPattern: RegExp,
  maxPattern: RegExp,
  missingReason: string,
): Info<{ min: number; max: number }> {
  if (!section) return unavailable(missingReason);
  const min = extractNumber(section.text, minPattern);
  const max = extractNumber(section.text, maxPattern);
  if (min === undefined || max === undefined || min > max) return unavailable(missingReason);
  return ctx.fact({ min, max }, section.path);
}

function buildAccessoryReferences(ctx: NormalizeContext, raw: RawProduct): AccessoryReference[] {
  const seen = new Set<string>();
  const result: AccessoryReference[] = [];
  raw.functionalities.forEach((section, i) => {
    const path = `functionalities[${i}].functionalityValue`;
    for (const mention of findProductReferences(section.functionalityValue)) {
      if (seen.has(mention.reference)) continue;
      seen.add(mention.reference);
      result.push({
        reference: ctx.fact(mention.reference, path),
        context: ctx.fact(mention.sentence, path),
      });
    }
  });
  return result;
}

export function normalizeBike(ctx: NormalizeContext, raw: RawProduct): BikeProduct {
  const base = buildBase(ctx, raw);
  const conflicts: DataConflict[] = [];

  const sizes = [
    ...new Map(
      base.variants.flatMap((v) => v.sizes).map((offer) => [offer.size.value, offer.sortOrder]),
    ),
  ]
    .sort((a, b) => a[1] - b[1])
    .map(([size]) => size);
  const sizeSpecs = buildSizeSpecs(ctx, raw, sizes);

  const weightConflict = buildWeightConflict(ctx, raw, sizeSpecs);
  if (weightConflict) conflicts.push(weightConflict);

  const charts = buildCharts(ctx, raw);
  const heightConflict = heightRangeConflict(sizeSpecs, charts.fitChart);
  if (heightConflict) conflicts.push(heightConflict);

  const sizeGuide = findSection(raw, /CHOISIR LA TAILLE/i);
  const advice = sizeGuide ? findSentence(sizeGuide.text, /entre 2 tailles/i) : undefined;

  return {
    ...base,
    kind: 'bike',
    sizeSpecs,
    betweenSizesAdvice:
      advice && sizeGuide
        ? ctx.fact(advice, sizeGuide.path)
        : unavailable('Pas de conseil entre deux tailles.'),
    maxTotalLoadKg: buildMaxLoad(ctx, raw, conflicts),
    tyrePressureBar: buildRange(
      ctx,
      findSection(raw, /PNEUS/i),
      /mini\s*:\s*([\d,.]+)\s*bar/i,
      /maxi\s*:\s*([\d,.]+)\s*bar/i,
      'Pression des pneus non fournie.',
    ),
    tyreWidthMm: buildRange(
      ctx,
      findSection(raw, /ROUES/i),
      /minimum de\s*(\d+)\s*mm/i,
      /maximum\s*(\d+)\s*mm/i,
      'Largeurs de pneus compatibles non fournies.',
    ),
    accessoryReferences: buildAccessoryReferences(ctx, raw),
    manualUrl: optionalText(ctx, raw.notice, 'notice', 'Notice non fournie.'),
    ...charts,
    conflicts: [...base.conflicts, ...conflicts],
  };
}
