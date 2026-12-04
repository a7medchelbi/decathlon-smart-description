import { z } from 'zod';

/**
 * Zod schemas for the official Decathlon dataset (src/data/raw/*.json).
 * Only the fields the application uses are declared; unknown keys are
 * stripped. Fields present in only one of the two files are optional.
 */

const idLabel = z.object({ id: z.string(), label: z.string() });

const rawSku = z.object({
  skuId: z.string(),
  size: z.string(),
  sizeValueSortOrder: z.string().optional(),
  state: z.string(),
  isSkuAvailable: z.boolean(),
  sellableOnline: z.boolean(),
  availableInStores: z.array(z.string()).optional(),
  price: z.number().nonnegative(),
  currency: z.string(),
  previousPrice: z.number().nonnegative().optional(),
  discountRate: z.number().optional(),
  discountStartDate: z.string().optional(),
  discountEndDate: z.string().optional(),
  priceStart: z.string().optional(),
  priceEnd: z.string().optional(),
  itemQuantity: z.number().int().positive().optional(),
  pricePerUnit: z.number().nonnegative().optional(),
  weight: z.object({ unitText: z.string(), value: z.number() }).optional(),
});

const rawImage = z.object({ url: z.url() });

const rawModel = z.object({
  modelId: z.string(),
  webLabel: z.string(),
  colors: z
    .array(z.object({ colorId: z.string(), colorLabel: z.string(), colorHexa: z.string() }))
    .min(1),
  composition: z.string().optional(),
  isModelAvailable: z.boolean(),
  medias: z.object({
    images: z.object({ product: z.array(rawImage), context: z.array(rawImage) }),
  }),
  url: z.string(),
  sparePartsUrl: z.string().optional(),
  skus: z.array(rawSku).min(1),
});

export const rawProductSchema = z.object({
  freshness: z.object({ loaderUpdateDate: z.string() }),
  supermodelId: z.string(),
  webLabel: z.string(),
  brandLabel: z.string(),
  natureLabel: z.string(),
  parentProductNatureLabel: z.string(),
  productNatureGroupLevel2: idLabel,
  availableColors: z.array(
    z.object({
      channels: z.array(z.string()),
      values: z.array(z.object({ id: z.string(), label: z.string(), hexa: z.string() })).min(1),
    }),
  ),
  catchline: z.string(),
  designedFor: z.string(),
  labTests: z.string().optional(),
  maintenanceAdv: z.string().optional(),
  storageAdv: z.string().optional(),
  usageRestriction: z.string().optional(),
  notice: z.url().optional(),
  guarantee: z.string().optional(),
  communicationWeight: z.string().optional(),
  careSymbols: z.array(z.object({ careSymbolId: z.string(), careSymbolLabel: z.string() })),
  careInstructions: z.array(z.object({ id: z.string(), name: z.string() })),
  functionalities: z.array(
    z.object({ functionalityTitle: z.string(), functionalityValue: z.string() }),
  ),
  productBenefits: z.array(
    z.object({
      productBenefitId: z.string(),
      productBenefitLabel: z.string(),
      productBenefitValue: z.string(),
    }),
  ),
  structurationValues: z.array(
    z.object({
      structurationValueStructurationTypeId: z.string(),
      structurationTypeLabel: z.string(),
      structurationValueLabel: z.string(),
    }),
  ),
  sports: z.array(z.object({ sportId: z.number(), sportLabel: z.string() })),
  genderSuitabilities: z.array(z.object({ id: z.string(), name: z.string() })),
  reviews: z.object({ notation: z.number().min(0).max(5), count: z.number().int().nonnegative() }),
  climateImpactKgCO2e: z
    .object({
      total: z.string(),
      production: z.string(),
      transport: z.string(),
      use: z.string(),
      endOfLife: z.string(),
    })
    .optional(),
  models: z.array(rawModel).min(1),
});

export type RawProduct = z.infer<typeof rawProductSchema>;
export type RawModel = z.infer<typeof rawModel>;
export type RawSku = z.infer<typeof rawSku>;
