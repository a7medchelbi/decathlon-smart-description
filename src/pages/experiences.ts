import type { ProductKind } from '../types/product.ts';

/** Sections a product page can show; order and labels depend on the experience. */
export type SectionId = 'highlights' | 'sports' | 'specs' | 'details' | 'care';

export interface Experience {
  /** Short label of the experience, shown above the title. */
  readonly eyebrow: string;
  readonly sections: readonly {
    readonly id: SectionId;
    readonly title: string;
    readonly intro?: string;
  }[];
}

/**
 * UI copy and structure per experience. Contains no product facts:
 * every value displayed in these sections comes from the normalized data.
 */
export const EXPERIENCES: Readonly<Record<ProductKind, Experience>> = {
  textile: {
    eyebrow: 'Essentiel du quotidien',
    sections: [
      { id: 'highlights', title: 'Les points forts' },
      {
        id: 'sports',
        title: 'Pensées pour',
        intro: 'Les sports pour lesquels ce produit est référencé.',
      },
      { id: 'specs', title: 'En bref' },
      { id: 'care', title: 'Entretien et durabilité' },
      { id: 'details', title: 'Le détail qui compte' },
    ],
  },
  bike: {
    eyebrow: 'Matériel technique',
    sections: [
      { id: 'highlights', title: 'Performances clés' },
      { id: 'specs', title: 'Fiche technique' },
      {
        id: 'details',
        title: 'Conception et composants',
        intro: 'Le détail de chaque élément, tel que décrit par la fiche officielle.',
      },
      { id: 'care', title: 'Entretien, garantie et tests' },
      { id: 'sports', title: 'Pratiques' },
    ],
  },
};
