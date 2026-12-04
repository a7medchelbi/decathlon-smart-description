import type { Product } from '../../types/product.ts';
import { resolve, type ResolvedDescription } from './descriptions.ts';
import { buildFactSheet } from './factSheet.ts';
import { validateDescription, type Level } from './validate.ts';

export type LiveResult =
  | { readonly status: 'ok'; readonly description: ResolvedDescription; readonly model: string }
  | { readonly status: 'unavailable'; readonly message: string }
  | { readonly status: 'rejected'; readonly message: string };

const UNAVAILABLE: Record<number, string> = {
  404: 'L’IA en direct n’est pas configurée sur ce déploiement.',
  503: 'L’IA en direct n’est pas configurée sur ce déploiement.',
  429: 'L’IA en direct est très sollicitée : réessayez dans un instant.',
};

/**
 * Asks the serverless endpoint for a fresh rewrite, then validates it against
 * the client's own fact sheet. Any failure leaves the reviewed text in place.
 */
export async function requestLiveDescription(
  product: Product,
  level: Level,
  fetchImpl: typeof fetch = fetch,
): Promise<LiveResult> {
  let response: Response;
  try {
    response = await fetchImpl('/api/personalize', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ productId: product.id, level }),
    });
  } catch {
    return { status: 'unavailable', message: 'Service d’IA injoignable (hors ligne ?).' };
  }
  if (!response.ok) {
    return {
      status: 'unavailable',
      message: UNAVAILABLE[response.status] ?? 'L’IA en direct est indisponible pour le moment.',
    };
  }
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    return { status: 'unavailable', message: 'Réponse de l’IA illisible.' };
  }
  const sheet = buildFactSheet(product);
  const checked = validateDescription(body, sheet);
  if (!checked.ok) {
    return {
      status: 'rejected',
      message: `Texte de l’IA rejeté par le vérificateur (${checked.issues.length} problème${checked.issues.length > 1 ? 's' : ''}) : le texte vérifié reste affiché.`,
    };
  }
  const model =
    typeof body === 'object' && body !== null && 'model' in body && typeof body.model === 'string'
      ? body.model
      : 'Claude';
  return { status: 'ok', description: resolve(checked.description, sheet, 'live', level), model };
}
