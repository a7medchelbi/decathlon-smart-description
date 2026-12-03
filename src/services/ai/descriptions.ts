import generated from '../../data/generated/descriptions.json';
import type { Product, ProductId } from '../../types/product.ts';
import { buildFactSheet, type SheetFact } from './factSheet.ts';
import { validateDescription, type Description, type Level } from './validate.ts';

/** Where the text shown to the user comes from. */
export type DescriptionOrigin = 'generated' | 'live' | 'fallback';

export interface ResolvedSentence {
  readonly text: string;
  readonly facts: readonly SheetFact[];
}

export interface ResolvedDescription {
  readonly origin: DescriptionOrigin;
  readonly level: Level;
  readonly sentences: readonly ResolvedSentence[];
}

export const GENERATED_PROVENANCE = generated.provenance;

const products = generated.products as Partial<Record<ProductId, Partial<Record<Level, unknown>>>>;

export function resolve(
  description: Description,
  sheet: readonly SheetFact[],
  origin: DescriptionOrigin,
  level: Level,
): ResolvedDescription {
  const byId = new Map(sheet.map((fact) => [fact.id, fact]));
  return {
    origin,
    level,
    sentences: description.sentences.map((s) => ({
      text: s.text,
      facts: s.facts.flatMap((id) => byId.get(id) ?? []),
    })),
  };
}

const pick = (sheet: readonly SheetFact[], ids: readonly string[]) =>
  ids.flatMap((id) => sheet.filter((f) => f.id === id || f.id.startsWith(`${id}.`)));

/**
 * Deterministic description that quotes the facts verbatim. Used when no
 * validated text exists for the product and level, or the validation fails.
 */
export function fallbackDescription(sheet: readonly SheetFact[], level: Level): Description {
  const quote = (facts: readonly SheetFact[], withLabel: boolean) =>
    facts.map((f) => ({
      text: withLabel ? `${f.label} : ${f.value}` : f.value,
      facts: [f.id],
    }));
  if (level === 'debutant') {
    return { sentences: quote(pick(sheet, ['catchline', 'benefit']).slice(0, 4), false) };
  }
  if (level === 'intermediaire') {
    return { sentences: quote(pick(sheet, ['benefit', 'warranty']).slice(0, 6), false) };
  }
  return { sentences: quote(pick(sheet, ['attr']).slice(0, 8), true) };
}

/**
 * The description for a level: the pre-generated text when it passes the
 * validator against the current data, otherwise the factual fallback.
 */
export function describeFor(product: Product, level: Level): ResolvedDescription {
  const sheet = buildFactSheet(product);
  const candidate = products[product.id]?.[level];
  const checked = candidate === undefined ? undefined : validateDescription(candidate, sheet);
  if (checked?.ok) return resolve(checked.description, sheet, 'generated', level);
  return resolve(fallbackDescription(sheet, level), sheet, 'fallback', level);
}
