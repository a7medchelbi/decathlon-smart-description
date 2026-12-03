import type { DataConflict, DataNotice, DatasetFile, Fact, Info, Unavailable } from './fact.ts';

/** Experience families: each one gets its own page layout. */
export type ProductKind = 'textile' | 'bike';

export type ProductId = 'chaussettes' | 'velo';

export interface Attribute {
  /** Attribute type label from the dataset, e.g. "type de freins". */
  readonly label: string;
  readonly values: readonly Fact<string>[];
}

export interface TextSection {
  readonly title: Fact<string>;
  readonly body: Fact<string>;
}

export interface Benefit {
  readonly label: Fact<string>;
  readonly text: Fact<string>;
}

/** Price state at a given moment; see services/rules/price.ts. */
export interface PromoInfo {
  readonly previousPrice: Fact<number>;
  readonly discountRatePercent: Info<number>;
  /** ISO date-time the promotional price stops applying. */
  readonly endsAt: Info<string>;
}

export interface SizeOffer {
  readonly skuId: string;
  readonly size: Fact<string>;
  readonly sortOrder: number;
  readonly price: Fact<number>;
  readonly currency: string;
  readonly promo: PromoInfo | null;
  /** Units per pack (socks: pairs per lot). */
  readonly itemQuantity: Info<number>;
  readonly pricePerItem: Info<number>;
  /** Computed: ACTIVE state + SKU available + colour sold on the WEB channel. */
  readonly purchasableOnline: Fact<boolean>;
  /** Computed: number of store codes listed (store names are not in the dataset). */
  readonly storeCount: Fact<number>;
}

export interface ColorVariant {
  readonly modelId: string;
  readonly label: Fact<string>;
  readonly colorName: Fact<string>;
  readonly hex: Fact<string>;
  readonly composition: Info<string>;
  readonly images: readonly Fact<string>[];
  readonly sizes: readonly SizeOffer[];
  /** Computed: inactive SKUs or not sold online. Hidden from the normal selector. */
  readonly isLegacy: Fact<boolean>;
  readonly productUrl: Fact<string>;
  readonly sparePartsUrl: Info<string>;
}

export interface Warranty {
  /** Leading value of the `guarantee` field; the dataset gives no unit. */
  readonly value: Info<string>;
  readonly details: Info<string>;
}

export interface CareInfo {
  readonly symbols: readonly Fact<string>[];
  readonly instructions: readonly Fact<string>[];
  readonly maintenance: Info<string>;
  readonly storage: Info<string>;
}

export interface ProductBase {
  readonly id: ProductId;
  readonly file: DatasetFile;
  readonly supermodelId: string;
  readonly name: Fact<string>;
  readonly brand: Fact<string>;
  readonly nature: Fact<string>;
  readonly catchline: Fact<string>;
  readonly designedFor: Fact<string>;
  readonly practiceLevels: readonly Fact<string>[];
  readonly attributes: readonly Attribute[];
  readonly benefits: readonly Benefit[];
  readonly sections: readonly TextSection[];
  readonly sports: readonly Fact<string>[];
  readonly genders: readonly Fact<string>[];
  readonly care: CareInfo;
  readonly labTests: Info<string>;
  readonly warranty: Warranty;
  readonly rating: {
    readonly average: Fact<number>;
    readonly count: Fact<number>;
    /** Review texts are not part of the dataset. */
    readonly reviews: Info<readonly string[]>;
  };
  readonly variants: readonly ColorVariant[];
  /** Export date of the dataset: prices and stock are a snapshot of it. */
  readonly snapshotDate: Fact<string>;
  readonly conflicts: readonly DataConflict[];
  readonly notices: readonly DataNotice[];
}

export interface ClimateImpact {
  readonly totalKg: Fact<number>;
  readonly productionKg: Fact<number>;
  readonly transportKg: Fact<number>;
  readonly useKg: Fact<number>;
  readonly endOfLifeKg: Fact<number>;
}

export interface TextileProduct extends ProductBase {
  readonly kind: 'textile';
  /** Each phase is its own dataset fact. */
  readonly climateImpact: ClimateImpact | Unavailable;
}

export interface SizeRange {
  readonly minCm: number;
  readonly maxCm: number;
}

export interface BikeSizeSpec {
  readonly size: string;
  readonly riderHeight: Info<SizeRange>;
  readonly handlebarWidthMm: Info<number>;
  readonly stemLengthMm: Info<number>;
  readonly crankLengthMm: Info<number>;
  readonly seatpostLengthMm: Info<number>;
  /** Approximate weight for this size (the dataset says "approximativement"). */
  readonly weightKg: Info<number>;
}

export interface Range {
  readonly min: number;
  readonly max: number;
}

/** One geometry measurement per size, transcribed from the official geometry chart. */
export interface GeometryRow {
  readonly code: string;
  readonly label: string;
  readonly unit: string;
  readonly values: Readonly<Record<string, Fact<number>>>;
}

/** Fit chart row (official image): rider height, inseam and saddle height range. */
export interface FitChartRow {
  readonly size: string;
  readonly riderHeightCm: Fact<Range>;
  readonly inseamCm: Fact<Range>;
  readonly saddleHeightMm: Fact<Range>;
}

export interface AccessoryReference {
  /** Decathlon product reference quoted in the dataset text. */
  readonly reference: Fact<string>;
  /** The sentence the reference appears in, for context. */
  readonly context: Fact<string>;
}

export interface BikeProduct extends ProductBase {
  readonly kind: 'bike';
  /** One entry per size sold, in size order. */
  readonly sizeSpecs: readonly BikeSizeSpec[];
  /** The dataset's advice for riders between two sizes. */
  readonly betweenSizesAdvice: Info<string>;
  readonly maxTotalLoadKg: Info<number>;
  readonly tyrePressureBar: Info<{ readonly min: number; readonly max: number }>;
  readonly tyreWidthMm: Info<{ readonly min: number; readonly max: number }>;
  readonly accessoryReferences: readonly AccessoryReference[];
  readonly manualUrl: Info<string>;
  /** Transcribed from the official chart images; empty when the images are missing. */
  readonly geometry: readonly GeometryRow[];
  readonly fitChart: readonly FitChartRow[];
  readonly chartImages: { readonly fit: Info<string>; readonly geometry: Info<string> };
}

export type Product = TextileProduct | BikeProduct;
