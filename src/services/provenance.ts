import type { Source } from '../types/fact.ts';
import { formatDate } from './format.ts';

export interface SourceDescription {
  /** Short label, e.g. "Donnée officielle". */
  label: string;
  /** Details lines shown in the provenance popover. */
  details: string[];
}

/** French, user-facing description of where a value comes from. */
export function describeSource(source: Source): SourceDescription {
  switch (source.kind) {
    case 'dataset':
      return {
        label: 'Donnée officielle',
        details: [`Jeu de données Decathlon · ${source.file}`, `Champ : ${source.path}`],
      };
    case 'computed':
      return {
        label: 'Valeur calculée',
        details: [
          `Calcul : ${source.formula}`,
          ...source.inputs.map((input) => `À partir de : ${input.file} › ${input.path}`),
        ],
      };
    case 'external':
      return {
        label: 'Source officielle externe',
        details: [source.url, `Consulté le ${formatDate(source.retrievedAt)}`],
      };
    case 'editorial':
      return {
        label: 'Explication générale',
        details: ['Texte de l’équipe, sans information spécifique au produit.'],
      };
  }
}
