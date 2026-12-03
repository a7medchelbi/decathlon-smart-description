import { z } from 'zod';
import { numbersIn, type SheetFact } from './factSheet.ts';

export const LEVELS = ['debutant', 'intermediaire', 'expert'] as const;
export type Level = (typeof LEVELS)[number];

export const LEVEL_LABELS: Readonly<Record<Level, string>> = {
  debutant: 'Débutant',
  intermediaire: 'Intermédiaire',
  expert: 'Expert',
};

/** Shape every description must have, whether pre-generated or live. */
export const descriptionSchema = z.object({
  sentences: z
    .array(
      z.object({
        text: z.string().min(1).max(400),
        facts: z.array(z.string()).min(1).max(6),
      }),
    )
    .min(1)
    .max(8),
});
export type Description = z.infer<typeof descriptionSchema>;

/** Marketing claims the data cannot back. */
const BLOCKLIST = [
  /\bmeilleur/i,
  /\ble plus\b/i,
  /\bla plus\b/i,
  /\bles plus\b/i,
  /\bincroyable/i,
  /\bparfait/i,
  /\bimbattable/i,
  /\brévolutionnaire/i,
  /\bunique\b/i,
  /\bidéal(e|es|s)?\b/i,
  /\b100 ?%/i,
  /\bprix\b/i,
  /€/,
  /\bpromo/i,
  /\bstock\b/i,
  /\bavis (des )?clients? (disent|adorent|trouvent)/i,
];

export interface ValidationIssue {
  readonly sentence: number;
  readonly message: string;
}

const close = (a: number, b: number) => Math.abs(a - b) < 1e-9;

/**
 * Checks a description against the fact sheet: schema, every cited fact exists,
 * every number is present in the cited facts, no blocked claim. Returns the
 * list of issues (empty when valid).
 */
export function validateDescription(
  input: unknown,
  sheet: readonly SheetFact[],
): { ok: true; description: Description } | { ok: false; issues: ValidationIssue[] } {
  const parsed = descriptionSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, issues: [{ sentence: -1, message: 'Format de réponse invalide.' }] };
  }
  const byId = new Map(sheet.map((fact) => [fact.id, fact]));
  const issues: ValidationIssue[] = [];
  parsed.data.sentences.forEach((sentence, index) => {
    const cited = sentence.facts.map((id) => byId.get(id));
    const unknown = sentence.facts.filter((_, i) => !cited[i]);
    if (unknown.length > 0) {
      issues.push({ sentence: index, message: `Faits inconnus : ${unknown.join(', ')}` });
    }
    const allowed = cited.flatMap((fact) =>
      fact ? [...numbersIn(fact.value), ...numbersIn(fact.label)] : [],
    );
    for (const number of numbersIn(sentence.text)) {
      if (!allowed.some((n) => close(n, number))) {
        issues.push({ sentence: index, message: `Nombre non sourcé : ${number}` });
      }
    }
    const citedText = cited.map((fact) => fact?.value ?? '').join(' ');
    for (const pattern of BLOCKLIST) {
      // A wording is only allowed when the official text it cites uses it too.
      if (pattern.test(sentence.text) && !pattern.test(citedText)) {
        issues.push({ sentence: index, message: `Affirmation interdite : ${pattern.source}` });
      }
    }
  });
  return issues.length === 0 ? { ok: true, description: parsed.data } : { ok: false, issues };
}
