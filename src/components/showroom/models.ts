import type { ProductId } from '../../types/product.ts';

/**
 * Optional 3D models. A product gets the "3D" mode of the showroom only when
 * a real GLB file is listed here. Such a model is AI-generated from the
 * official photos: its hidden sides are reconstructed, so it is always
 * labelled approximate and the official photo stays the reference.
 *
 * Empty on purpose: no model has been generated yet (the Meshy account was
 * not available in the build environment). Add an entry when a reviewed GLB
 * is placed in public/models/.
 */
export interface ModelAsset {
  /** Public URL of the optimised GLB, e.g. /models/velo-8766974.glb */
  readonly src: string;
  readonly generator: string;
  /** ISO date of generation. */
  readonly generatedOn: string;
  /** Dataset paths of the official photos used as references. */
  readonly references: readonly string[];
}

export const MODELS: Readonly<Partial<Record<ProductId, ModelAsset>>> = {};
