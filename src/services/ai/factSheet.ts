import { isAvailable, type Info, type Source } from '../../types/fact.ts';
import type { Product } from '../../types/product.ts';
import { capitalize, formatNumber } from '../format.ts';

/** One citable fact: the only material AI or template text may use. */
export interface SheetFact {
  readonly id: string;
  readonly label: string;
  /** Human-readable French value, exactly as it may be quoted. */
  readonly value: string;
  readonly source: Source;
}

const slug = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

function push(
  out: SheetFact[],
  id: string,
  label: string,
  info: Info<unknown> | undefined,
  render: (value: never) => string = String,
) {
  if (!info || !isAvailable(info)) return;
  out.push({ id, label, value: render(info.value as never), source: info.source });
}

/**
 * Flat, citable fact sheet built from the normalized product. Prices and stock
 * are deliberately excluded: they are a dated snapshot shown elsewhere.
 */
export function buildFactSheet(product: Product): SheetFact[] {
  const out: SheetFact[] = [];
  push(out, 'name', 'Nom', product.name);
  push(out, 'brand', 'Marque', product.brand);
  push(out, 'catchline', 'Accroche', product.catchline);
  push(out, 'designedFor', 'Conçu pour', product.designedFor);
  product.practiceLevels.forEach((level, i) =>
    push(out, `level.${i}`, 'Niveau de pratique', level),
  );
  product.benefits.forEach((b, i) => {
    out.push({
      id: `benefit.${i}`,
      label: `Point fort : ${b.label.value}`,
      value: b.text.value,
      source: b.text.source,
    });
  });
  for (const attribute of product.attributes) {
    const first = attribute.values[0];
    if (!first) continue;
    out.push({
      id: `attr.${slug(attribute.label)}`,
      label: capitalize(attribute.label),
      value: attribute.values.map((v) => v.value).join(', '),
      source: first.source,
    });
  }
  if (product.sports[0]) {
    out.push({
      id: 'sports',
      label: 'Sports',
      value: product.sports.map((s) => s.value).join(', '),
      source: product.sports[0].source,
    });
  }
  product.care.instructions.forEach((c, i) => push(out, `care.${i}`, 'Entretien', c));
  const maintenance = product.care.maintenance;
  if (
    !product.care.instructions.some(
      (c) => isAvailable(maintenance) && c.value === maintenance.value,
    )
  ) {
    push(out, 'care.maintenance', 'Entretien courant', maintenance);
  }
  push(out, 'warranty', 'Garantie', product.warranty.details);
  push(out, 'rating.average', 'Note moyenne sur 5', product.rating.average, (v: number) =>
    formatNumber(v),
  );
  push(out, 'rating.count', 'Nombre d’avis', product.rating.count, (v: number) => String(v));

  const firstVariant = product.variants.find((v) => !v.isLegacy.value) ?? product.variants[0];
  push(out, 'pack', 'Paires par lot', firstVariant?.sizes[0]?.itemQuantity, (v: number) =>
    String(v),
  );
  push(out, 'composition', 'Composition', firstVariant?.composition);

  if (product.kind === 'textile') {
    if ('totalKg' in product.climateImpact) {
      push(
        out,
        'climate.total',
        'Impact climat total (kg CO₂e)',
        product.climateImpact.totalKg,
        (v: number) => formatNumber(v),
      );
    }
  } else {
    push(out, 'maxLoad', 'Charge maximale (kg)', product.maxTotalLoadKg, (v: number) => String(v));
    push(
      out,
      'tyrePressure',
      'Pression des pneus (bar)',
      product.tyrePressureBar,
      (v: { min: number; max: number }) => `${formatNumber(v.min)} à ${formatNumber(v.max)} bar`,
    );
    push(
      out,
      'tyreWidth',
      'Largeur de pneus compatible (mm)',
      product.tyreWidthMm,
      (v: { min: number; max: number }) => `${v.min} à ${v.max} mm`,
    );
    push(out, 'betweenSizes', 'Entre deux tailles', product.betweenSizesAdvice);
    for (const spec of product.sizeSpecs) {
      push(
        out,
        `weight.${spec.size}`,
        `Poids environ en taille ${spec.size} (kg)`,
        spec.weightKg,
        (v: number) => formatNumber(v),
      );
    }
  }
  return out;
}

/** Numbers that appear in a text ("10,88" → 10.88, "12x142" → 12, 142). */
export function numbersIn(text: string): number[] {
  return [...text.matchAll(/\d+(?:[.,]\d+)?/g)].map((m) => Number(m[0].replace(',', '.')));
}
