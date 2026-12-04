import { z } from 'zod';

const sizeKey = z.enum(['XS', 'S', 'M', 'L', 'XL']);
const pair = z.tuple([z.number(), z.number()]).refine(([min, max]) => min < max, 'min < max');
const perSizeRange = z.record(sizeKey, pair);

/** Transcription of the official chart images found in velo.json (see the JSON's provenance). */
export const bikeChartsSchema = z.object({
  provenance: z.object({
    description: z.string(),
    transcribedOn: z.iso.date(),
    fitImagePath: z.string(),
    geometryImagePath: z.string(),
  }),
  sizes: z.array(sizeKey).min(1),
  fit: z.object({
    riderHeightCm: perSizeRange,
    inseamCm: perSizeRange,
    saddleHeightMm: perSizeRange,
  }),
  geometry: z.array(
    z.object({
      code: z.string(),
      label: z.string(),
      unit: z.string(),
      values: z.record(sizeKey, z.number().positive()),
    }),
  ),
});

export type BikeCharts = z.infer<typeof bikeChartsSchema>;
