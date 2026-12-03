import chartsJson from '../../data/enrichment/velo-charts.json';
import { bikeChartsSchema, type BikeCharts } from '../../types/enrichment.ts';
import {
  isAvailable,
  unavailable,
  type DataConflict,
  type Fact,
  type Info,
} from '../../types/fact.ts';
import type { BikeSizeSpec, FitChartRow, GeometryRow, Range } from '../../types/product.ts';
import type { RawProduct } from '../../types/raw.ts';
import type { NormalizeContext } from './common.ts';

const TRANSCRIBED = 'transcrit de l’image officielle';

function imageAt(raw: RawProduct, path: string): string | undefined {
  const match = /^models\[(\d+)\]\.medias\.images\.product\[(\d+)\]\.url$/.exec(path);
  if (!match) return undefined;
  return raw.models[Number(match[1])]?.medias.images.product[Number(match[2])]?.url;
}

export interface ChartData {
  geometry: GeometryRow[];
  fitChart: FitChartRow[];
  chartImages: { fit: Info<string>; geometry: Info<string> };
}

/**
 * Attaches the transcribed official charts. Each value cites the dataset path of
 * the image it was read from; if the image is not in the dataset, nothing is shown.
 */
export function buildCharts(
  ctx: NormalizeContext,
  raw: RawProduct,
  charts: unknown = chartsJson,
): ChartData {
  const parsed = bikeChartsSchema.safeParse(charts);
  const empty: ChartData = {
    geometry: [],
    fitChart: [],
    chartImages: {
      fit: unavailable('Schéma de taille non disponible.'),
      geometry: unavailable('Schéma de géométrie non disponible.'),
    },
  };
  if (!parsed.success) return empty;
  const data: BikeCharts = parsed.data;
  const { fitImagePath, geometryImagePath } = data.provenance;
  const fitUrl = imageAt(raw, fitImagePath);
  const geometryUrl = imageAt(raw, geometryImagePath);

  const geometry: GeometryRow[] = geometryUrl
    ? data.geometry.map((row) => ({
        code: row.code,
        label: row.label,
        unit: row.unit,
        values: Object.fromEntries(
          Object.entries(row.values).map(([size, value]) => [
            size,
            ctx.fact(value, geometryImagePath, TRANSCRIBED),
          ]),
        ),
      }))
    : [];

  const range = ([min, max]: [number, number]): Range => ({ min, max });
  const fitChart: FitChartRow[] = fitUrl
    ? data.sizes.flatMap((size) => {
        const height = data.fit.riderHeightCm[size];
        const inseam = data.fit.inseamCm[size];
        const saddle = data.fit.saddleHeightMm[size];
        if (!height || !inseam || !saddle) return [];
        return [
          {
            size,
            riderHeightCm: ctx.fact(range(height), fitImagePath, TRANSCRIBED),
            inseamCm: ctx.fact(range(inseam), fitImagePath, TRANSCRIBED),
            saddleHeightMm: ctx.fact(range(saddle), fitImagePath, TRANSCRIBED),
          },
        ];
      })
    : [];

  return {
    geometry,
    fitChart,
    chartImages: {
      fit: fitUrl ? ctx.fact(fitUrl, fitImagePath) : empty.chartImages.fit,
      geometry: geometryUrl ? ctx.fact(geometryUrl, geometryImagePath) : empty.chartImages.geometry,
    },
  };
}

/** The text size guide and the official fit chart give different height ranges. */
export function heightRangeConflict(
  specs: readonly BikeSizeSpec[],
  fitChart: readonly FitChartRow[],
): DataConflict | undefined {
  const textParts: string[] = [];
  const chartParts: string[] = [];
  let textSource: Fact<unknown> | undefined;
  let differs = false;
  for (const row of fitChart) {
    const spec = specs.find((s) => s.size === row.size);
    if (!spec || !isAvailable(spec.riderHeight)) continue;
    textSource ??= spec.riderHeight;
    const text = spec.riderHeight.value;
    const chart = row.riderHeightCm.value;
    textParts.push(`${row.size} ${text.minCm}–${text.maxCm}`);
    chartParts.push(`${row.size} ${chart.min}–${chart.max}`);
    if (text.minCm !== chart.min || text.maxCm !== chart.max) differs = true;
  }
  const chartSource = fitChart[0]?.riderHeightCm.source;
  if (!differs || !textSource || !chartSource) return undefined;
  return {
    field: 'taille du cycliste (cm)',
    candidates: [
      { value: `Guide texte : ${textParts.join(', ')} cm`, source: textSource.source },
      { value: `Schéma officiel : ${chartParts.join(', ')} cm`, source: chartSource },
    ],
    resolution:
      'Le conseiller de taille affiche les deux sources. Si elles divergent, il propose la plus petite des tailles suggérées, conformément au conseil officiel « entre 2 tailles, prenez la plus petite ».',
  };
}
