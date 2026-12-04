import {
  computedFact,
  datasetFactFactory,
  unavailable,
  type DataNotice,
  type DatasetFile,
  type DatasetSource,
  type Fact,
  type Info,
} from '../../types/fact.ts';
import type {
  Attribute,
  ColorVariant,
  ProductBase,
  ProductId,
  PromoInfo,
  SizeOffer,
} from '../../types/product.ts';
import type { RawModel, RawProduct, RawSku } from '../../types/raw.ts';

const PRACTICE_LEVEL_TYPE_ID = '6';
const NOT_APPLICABLE = /^non concern/i;
const ONLINE_CHANNEL = 'WEB';

export interface NormalizeContext {
  readonly id: ProductId;
  readonly file: DatasetFile;
  readonly fact: ReturnType<typeof datasetFactFactory>;
  readonly src: (path: string) => DatasetSource;
  readonly notices: DataNotice[];
}

export function createContext(id: ProductId, file: DatasetFile): NormalizeContext {
  return {
    id,
    file,
    fact: datasetFactFactory(file),
    src: (path) => ({ kind: 'dataset', file, path }),
    notices: [],
  };
}

/** Optional dataset text → Fact, or Unavailable with a reason. */
export function optionalText(
  ctx: NormalizeContext,
  value: string | undefined,
  path: string,
  missingReason: string,
): Info<string> {
  const trimmed = value?.trim();
  return trimmed ? ctx.fact(trimmed, path) : unavailable(missingReason);
}

function buildAttributes(ctx: NormalizeContext, raw: RawProduct): Attribute[] {
  const byLabel = new Map<string, Fact<string>[]>();
  raw.structurationValues.forEach((entry, index) => {
    if (entry.structurationValueStructurationTypeId === PRACTICE_LEVEL_TYPE_ID) return;
    const value = entry.structurationValueLabel.trim();
    if (NOT_APPLICABLE.test(value)) return;
    const label = entry.structurationTypeLabel.trim();
    const values = byLabel.get(label) ?? [];
    values.push(ctx.fact(value, `structurationValues[${index}].structurationValueLabel`));
    byLabel.set(label, values);
  });
  return [...byLabel].map(([label, values]) => ({ label, values }));
}

function buildPromo(ctx: NormalizeContext, sku: RawSku, path: string): PromoInfo | null {
  if (sku.previousPrice === undefined || sku.previousPrice <= sku.price) return null;
  const endsAt = sku.discountEndDate ?? sku.priceEnd;
  const endsAtPath = sku.discountEndDate ? `${path}.discountEndDate` : `${path}.priceEnd`;
  return {
    previousPrice: ctx.fact(sku.previousPrice, `${path}.previousPrice`),
    discountRatePercent:
      sku.discountRate === undefined
        ? unavailable('Taux de remise non fourni.')
        : ctx.fact(sku.discountRate, `${path}.discountRate`),
    endsAt:
      endsAt === undefined
        ? unavailable('Date de fin de promotion non fournie.')
        : ctx.fact(endsAt, endsAtPath),
  };
}

function buildPricePerItem(ctx: NormalizeContext, sku: RawSku, path: string): Info<number> {
  if (sku.pricePerUnit !== undefined) return ctx.fact(sku.pricePerUnit, `${path}.pricePerUnit`);
  if (sku.itemQuantity !== undefined && sku.itemQuantity > 1) {
    return computedFact(
      Math.round((sku.price / sku.itemQuantity) * 100) / 100,
      'prix du lot ÷ nombre d’articles par lot (price / itemQuantity)',
      [ctx.src(`${path}.price`), ctx.src(`${path}.itemQuantity`)],
    );
  }
  return unavailable('Produit vendu à l’unité : pas de prix par article.');
}

function buildSizeOffer(
  ctx: NormalizeContext,
  sku: RawSku,
  path: string,
  colourOnWeb: boolean,
  channelsPath: string,
): SizeOffer {
  const purchasable = sku.state === 'ACTIVE' && sku.isSkuAvailable && colourOnWeb;
  const stores = sku.availableInStores;
  return {
    skuId: sku.skuId,
    size: ctx.fact(sku.size, `${path}.size`),
    sortOrder: Number(sku.sizeValueSortOrder ?? 0),
    price: ctx.fact(sku.price, `${path}.price`),
    currency: sku.currency,
    promo: buildPromo(ctx, sku, path),
    itemQuantity:
      sku.itemQuantity === undefined
        ? unavailable('Quantité par lot non fournie.')
        : ctx.fact(sku.itemQuantity, `${path}.itemQuantity`),
    pricePerItem: buildPricePerItem(ctx, sku, path),
    purchasableOnline: computedFact(
      purchasable,
      "state = 'ACTIVE' ET isSkuAvailable ET canal WEB pour la couleur",
      [ctx.src(`${path}.state`), ctx.src(`${path}.isSkuAvailable`), ctx.src(channelsPath)],
    ),
    storeCount: computedFact(
      stores?.length ?? 0,
      'nombre de codes magasin dans availableInStores (champ absent = 0)',
      [ctx.src(`${path}.availableInStores`)],
    ),
  };
}

function buildVariant(
  ctx: NormalizeContext,
  raw: RawProduct,
  model: RawModel,
  modelIndex: number,
): ColorVariant {
  const path = `models[${modelIndex}]`;
  const color = model.colors[0];
  if (!color) throw new Error(`${path}.colors is empty`);
  const colourIndex = raw.availableColors.findIndex((c) => c.values[0]?.id === color.colorId);
  const channels = raw.availableColors[colourIndex]?.channels ?? [];
  const channelsPath = `availableColors[${colourIndex}].channels`;
  const colourOnWeb = channels.includes(ONLINE_CHANNEL);

  const sizes = model.skus
    .map((sku, i) => buildSizeOffer(ctx, sku, `${path}.skus[${i}]`, colourOnWeb, channelsPath))
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const allInactive = model.skus.every((sku) => sku.state !== 'ACTIVE');
  const isLegacy = allInactive || !colourOnWeb;
  if (isLegacy) {
    ctx.notices.push({
      field: `${path}`,
      message: `Couleur « ${color.colorLabel} » masquée du sélecteur : références inactives ou non vendues en ligne.`,
      source: ctx.src(channelsPath),
    });
  }

  return {
    modelId: model.modelId,
    label: ctx.fact(model.webLabel, `${path}.webLabel`),
    colorName: ctx.fact(color.colorLabel, `${path}.colors[0].colorLabel`),
    hex: ctx.fact(color.colorHexa, `${path}.colors[0].colorHexa`),
    composition: optionalText(
      ctx,
      model.composition,
      `${path}.composition`,
      'Composition non fournie.',
    ),
    images: model.medias.images.product.map((image, i) =>
      ctx.fact(image.url, `${path}.medias.images.product[${i}].url`),
    ),
    sizes,
    isLegacy: computedFact(
      isLegacy,
      "toutes les références inactives OU couleur sans canal 'WEB'",
      [ctx.src(`${path}.skus[*].state`), ctx.src(channelsPath)],
    ),
    productUrl: ctx.fact(model.url, `${path}.url`),
    sparePartsUrl: optionalText(
      ctx,
      model.sparePartsUrl,
      `${path}.sparePartsUrl`,
      'Lien pièces détachées non fourni.',
    ),
  };
}

function buildWarranty(ctx: NormalizeContext, raw: RawProduct): ProductBase['warranty'] {
  if (!raw.guarantee?.trim()) {
    return {
      value: unavailable('Garantie non fournie.'),
      details: unavailable('Garantie non fournie.'),
    };
  }
  const [first = '', ...rest] = raw.guarantee.split('\n');
  ctx.notices.push({
    field: 'guarantee',
    message: `La garantie vaut « ${first.trim()} » sans unité précisée dans le jeu de données.`,
    source: ctx.src('guarantee'),
  });
  return {
    value: ctx.fact(first.trim(), 'guarantee', 'unité non précisée'),
    details: optionalText(ctx, rest.join('\n'), 'guarantee', 'Pas de détail de garantie.'),
  };
}

/** Fields shared by every product kind. */
export function buildBase(ctx: NormalizeContext, raw: RawProduct): ProductBase {
  const { fact } = ctx;
  ctx.notices.push({
    field: 'freshness.loaderUpdateDate',
    message: `Prix et stocks figés à la date d’export du jeu de données (${raw.freshness.loaderUpdateDate.slice(0, 10)}).`,
    source: ctx.src('freshness.loaderUpdateDate'),
  });

  return {
    id: ctx.id,
    file: ctx.file,
    supermodelId: raw.supermodelId,
    name: fact(raw.webLabel.trim(), 'webLabel'),
    brand: fact(raw.brandLabel, 'brandLabel'),
    nature: fact(raw.natureLabel, 'natureLabel'),
    catchline: fact(raw.catchline.trim(), 'catchline'),
    designedFor: fact(raw.designedFor.trim(), 'designedFor'),
    practiceLevels: raw.structurationValues.flatMap((entry, i) =>
      entry.structurationValueStructurationTypeId === PRACTICE_LEVEL_TYPE_ID
        ? [fact(entry.structurationValueLabel, `structurationValues[${i}].structurationValueLabel`)]
        : [],
    ),
    attributes: buildAttributes(ctx, raw),
    benefits: raw.productBenefits.map((benefit, i) => ({
      label: fact(benefit.productBenefitLabel, `productBenefits[${i}].productBenefitLabel`),
      text: fact(benefit.productBenefitValue.trim(), `productBenefits[${i}].productBenefitValue`),
    })),
    sections: raw.functionalities.map((section, i) => ({
      title: fact(section.functionalityTitle.trim(), `functionalities[${i}].functionalityTitle`),
      body: fact(section.functionalityValue.trim(), `functionalities[${i}].functionalityValue`),
    })),
    sports: raw.sports.map((sport, i) => fact(sport.sportLabel, `sports[${i}].sportLabel`)),
    genders: raw.genderSuitabilities.map((gender, i) =>
      fact(gender.name, `genderSuitabilities[${i}].name`),
    ),
    care: {
      symbols: raw.careSymbols.map((symbol, i) =>
        fact(symbol.careSymbolLabel, `careSymbols[${i}].careSymbolLabel`),
      ),
      instructions: raw.careInstructions.map((instruction, i) =>
        fact(instruction.name, `careInstructions[${i}].name`),
      ),
      maintenance: optionalText(
        ctx,
        raw.maintenanceAdv,
        'maintenanceAdv',
        'Conseils d’entretien non fournis.',
      ),
      storage: optionalText(ctx, raw.storageAdv, 'storageAdv', 'Conseils de stockage non fournis.'),
    },
    labTests: optionalText(ctx, raw.labTests, 'labTests', 'Tests non décrits.'),
    warranty: buildWarranty(ctx, raw),
    rating: {
      average: fact(raw.reviews.notation, 'reviews.notation'),
      count: fact(raw.reviews.count, 'reviews.count'),
      reviews: unavailable(
        'Les textes des avis clients ne sont pas fournis dans le jeu de données officiel (seuls la note moyenne et le nombre d’avis le sont).',
      ),
    },
    variants: raw.models.map((model, i) => buildVariant(ctx, raw, model, i)),
    snapshotDate: fact(raw.freshness.loaderUpdateDate, 'freshness.loaderUpdateDate'),
    conflicts: [],
    notices: ctx.notices,
  };
}
