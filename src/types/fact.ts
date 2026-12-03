/**
 * Provenance model. Every product value shown to the user is a `Fact` (with a
 * traceable source) or an `Unavailable` (with an explicit reason).
 */

export type DatasetFile = 'chaussettes.json' | 'velo.json';

export interface DatasetSource {
  kind: 'dataset';
  file: DatasetFile;
  /** JSON path inside the file, e.g. `models[0].skus[2].price`. */
  path: string;
}

export interface ComputedSource {
  kind: 'computed';
  /** Human-readable formula, e.g. `price / itemQuantity`. */
  formula: string;
  /** Sources of the values the computation used. */
  inputs: readonly DatasetSource[];
}

export interface ExternalSource {
  kind: 'external';
  url: string;
  /** ISO date (YYYY-MM-DD) the value was read on the official page. */
  retrievedAt: string;
}

export interface EditorialSource {
  kind: 'editorial';
}

export type Source = DatasetSource | ComputedSource | ExternalSource | EditorialSource;

export interface Fact<T> {
  readonly value: T;
  readonly source: Source;
  /** Optional qualifier shown with the value, e.g. "environ". */
  readonly note?: string;
}

export interface Unavailable {
  readonly unavailable: true;
  readonly reason: string;
}

export type Info<T> = Fact<T> | Unavailable;

export function isAvailable<T>(info: Info<T>): info is Fact<T> {
  return !('unavailable' in info);
}

export function unavailable(reason: string): Unavailable {
  return { unavailable: true, reason };
}

/** Returns a factory bound to one dataset file: `fact(value, path)`. */
export function datasetFactFactory(file: DatasetFile) {
  return function fact<T>(value: T, path: string, note?: string): Fact<T> {
    const source: DatasetSource = { kind: 'dataset', file, path };
    return note === undefined ? { value, source } : { value, source, note };
  };
}

export function computedFact<T>(
  value: T,
  formula: string,
  inputs: readonly DatasetSource[],
  note?: string,
): Fact<T> {
  const source: ComputedSource = { kind: 'computed', formula, inputs };
  return note === undefined ? { value, source } : { value, source, note };
}

/** A field where the dataset holds several incompatible values. */
export interface DataConflict {
  readonly field: string;
  readonly candidates: readonly Fact<string>[];
  /** How the application resolves it (shown in transparency mode). */
  readonly resolution: string;
}

/** A known limitation of the data (missing unit, missing range, excluded variant…). */
export interface DataNotice {
  readonly field: string;
  readonly message: string;
  readonly source?: Source;
}
