/**
 * Parsers for the semi-structured French text of the dataset
 * (e.g. "XS/S - 165 mm", "M : 173 - 180 cm", "mini : 2,5 bar").
 * Pure functions: they never guess, they return `undefined` / empty maps.
 */

const SIZE = '(?:XXS|XXL|XS|XL|S|M|L)';
const SIZE_GROUP = `${SIZE}(?:\\s*\\/\\s*${SIZE})*`;
const NUMBER = '\\d+(?:[.,]\\d+)?';

/** "172,5" → 172.5 ; returns undefined when not a number. */
export function parseFrenchNumber(input: string): number | undefined {
  const normalized = input.trim().replace(',', '.');
  if (!/^\d+(?:\.\d+)?$/.test(normalized)) return undefined;
  return Number(normalized);
}

/** "M/L/XL" → ["M", "L", "XL"] */
export function expandSizes(group: string): string[] {
  return group.split('/').map((size) => size.trim());
}

function linesAfter(text: string, anchor: RegExp): string[] | undefined {
  const match = anchor.exec(text);
  if (!match) return undefined;
  const rest = text.slice(match.index + match[0].length);
  // Drop the remainder of the anchor line, keep the following lines.
  return rest.split('\n').slice(1);
}

/**
 * Reads a list of "<sizes> - <value> <unit>" or "<sizes> : <value> <unit>"
 * lines that follows `anchor`. Stops at the first line that does not match
 * once the list has started. Values are keyed by individual size.
 */
export function extractSizeValues(text: string, anchor: RegExp, unit: string): Map<string, number> {
  const result = new Map<string, number>();
  const lines = linesAfter(text, anchor);
  if (!lines) return result;

  const linePattern = new RegExp(`^\\s*(${SIZE_GROUP})\\s*[-:]\\s*(${NUMBER})\\s*${unit}\\b`, 'i');
  let started = false;
  for (const line of lines) {
    const match = linePattern.exec(line);
    if (!match) {
      if (started || line.trim() !== '') break;
      continue;
    }
    started = true;
    const value = parseFrenchNumber(match[2] ?? '');
    if (value === undefined) continue;
    for (const size of expandSizes(match[1] ?? '')) result.set(size.toUpperCase(), value);
  }
  return result;
}

export interface HeightRange {
  minCm: number;
  maxCm: number;
}

/** Reads "XS : 154 - 165 cm" lines anywhere in the text. */
export function extractHeightRanges(text: string): Map<string, HeightRange> {
  const result = new Map<string, HeightRange>();
  const pattern = new RegExp(`^\\s*(${SIZE})\\s*:\\s*(\\d+)\\s*-\\s*(\\d+)\\s*cm\\b`, 'gim');
  for (const match of text.matchAll(pattern)) {
    const minCm = Number(match[2]);
    const maxCm = Number(match[3]);
    if (minCm < maxCm) result.set((match[1] ?? '').toUpperCase(), { minCm, maxCm });
  }
  return result;
}

/** First number captured by `pattern` (group 1), parsed as a French number. */
export function extractNumber(text: string, pattern: RegExp): number | undefined {
  const captured = pattern.exec(text)?.[1];
  return captured === undefined ? undefined : parseFrenchNumber(captured);
}

/** Splits text into sentences / lines and returns the first one containing `needle`. */
export function findSentence(text: string, needle: RegExp): string | undefined {
  return text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((sentence) => sentence.trim())
    .find((sentence) => needle.test(sentence));
}

export interface ReferenceMention {
  reference: string;
  sentence: string;
}

/** Finds 7-digit Decathlon product references and the sentence quoting them. */
export function findProductReferences(text: string): ReferenceMention[] {
  const mentions: ReferenceMention[] = [];
  for (const match of text.matchAll(/\b(\d{7})\b/g)) {
    const reference = match[1] ?? '';
    const sentence = findSentence(text, new RegExp(`\\b${reference}\\b`)) ?? reference;
    mentions.push({ reference, sentence });
  }
  return mentions;
}
