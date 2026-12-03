import type { Level } from '../../services/ai/validate.ts';
import type { Product } from '../../types/product.ts';

/** Level suggested by the dataset's practice levels ("débutant", "confirmé"…). */
export function suggestedLevel(product: Product): Level {
  const levels = product.practiceLevels.map((l) => l.value.toLowerCase());
  if (levels.some((l) => l.includes('expert'))) return 'expert';
  if (levels.some((l) => l.includes('débutant'))) return 'debutant';
  return 'intermediaire';
}
