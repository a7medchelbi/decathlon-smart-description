import type { ProductKind } from '../types/product.ts';

/** Sections a product page can show; order and labels depend on the experience. */
export type SectionId =
  | 'personalized'
  | 'reviews'
  | 'highlights'
  | 'sizeGuide'
  | 'pack'
  | 'durability'
  | 'geometry'
  | 'accessories'
  | 'repair'
  | 'sports'
  | 'specs'
  | 'details'
  | 'care';

export interface ExperienceSection {
  readonly id: SectionId;
  readonly title: string;
  readonly intro?: string;
}

export interface Experience {
  /** Short label of the experience, shown above the title. */
  readonly eyebrow: string;
  readonly sections: readonly ExperienceSection[];
}

/**
 * UI copy and structure per experience. Contains no product facts:
 * every value displayed in these sections comes from the normalized data.
 */
export const EXPERIENCES: Readonly<Record<ProductKind, Experience>> = {
  textile: {
    eyebrow: 'Essentiel du quotidien',
    sections: [
      { id: 'personalized', title: 'En clair, pour vous' },
      { id: 'highlights', title: 'Les points forts' },
      { id: 'sizeGuide', title: 'Trouver ma taille', intro: 'Votre pointure suffit.' },
      { id: 'pack', title: 'Combien de paires ?', intro: 'Vendues par lot : calculez simplement.' },
      { id: 'durability', title: 'Durabilité et entretien' },
      {
        id: 'sports',
        title: 'Pensées pour',
        intro: 'Pour qui et pour quoi : uniquement ce que dit la fiche officielle.',
      },
      { id: 'specs', title: 'En bref' },
      { id: 'reviews', title: 'Avis clients' },
      { id: 'details', title: 'Le détail qui compte' },
    ],
  },
  bike: {
    eyebrow: 'Matériel technique',
    sections: [
      {
        id: 'personalized',
        title: 'Description selon votre niveau',
        intro: 'Du langage simple à la fiche d’expert : même données, discours adapté.',
      },
      { id: 'highlights', title: 'Performances clés' },
      {
        id: 'sports',
        title: 'Sur le terrain',
        intro: 'Usages, limites et conseils publiés pour ce vélo.',
      },
      {
        id: 'sizeGuide',
        title: 'Trouver ma taille',
        intro:
          'Conseil fondé sur le guide texte et le schéma officiel des tailles, sans extrapolation.',
      },
      {
        id: 'geometry',
        title: 'Géométrie et ajustement',
        intro:
          'Toutes les cotes par taille ; la colonne de la taille choisie est mise en évidence.',
      },
      {
        id: 'accessories',
        title: 'Équiper mon vélo',
        intro:
          'Recommandations contextuelles, uniquement à partir de ce que dit la fiche officielle.',
      },
      { id: 'repair', title: 'Atelier, réparabilité et seconde vie' },
      { id: 'specs', title: 'Fiche technique' },
      {
        id: 'details',
        title: 'Conception et composants',
        intro: 'Le détail de chaque élément, tel que décrit par la fiche officielle.',
      },
      { id: 'reviews', title: 'Avis' },
    ],
  },
};
