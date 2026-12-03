import type { Level } from '../ai/validate.ts';

/**
 * Review sorting and summary engine. The official dataset only contains the
 * average rating and the review count, so this engine is never fed invented
 * data: the page shows it as unavailable until real review texts exist.
 */
export interface Review {
  readonly id: string;
  readonly rating: number;
  readonly text: string;
  /** ISO date. */
  readonly date: string;
  readonly helpfulCount?: number;
  /** Size bought, when the review states it. */
  readonly size?: string;
}

export interface ReviewContext {
  readonly level: Level;
  readonly size?: string | null;
  readonly now: Date;
}

const LEVEL_TERMS: Readonly<Record<Level, readonly string[]>> = {
  debutant: ['débutant', 'débuter', 'premier', 'facile', 'simple', 'confort'],
  intermediaire: ['sortie', 'entretien', 'réglage', 'durée', 'usure'],
  expert: ['compétition', 'performance', 'rigidité', 'géométrie', 'poids', 'transmission'],
};

/** Relevance score: matches the reader's level and size, recent and helpful reviews first. */
export function scoreReview(review: Review, context: ReviewContext): number {
  const text = review.text.toLowerCase();
  const levelHits = LEVEL_TERMS[context.level].filter((term) => text.includes(term)).length;
  const sizeMatch = context.size && review.size === context.size ? 2 : 0;
  const ageDays = (context.now.getTime() - new Date(review.date).getTime()) / 86_400_000;
  const recency = Number.isFinite(ageDays) ? Math.max(0, 1 - ageDays / 730) : 0;
  const helpful = Math.log1p(review.helpfulCount ?? 0) / 3;
  const substance = Math.min(review.text.length, 400) / 400;
  return levelHits + sizeMatch + recency + helpful + substance;
}

export function rankReviews(reviews: readonly Review[], context: ReviewContext): Review[] {
  return [...reviews].sort((a, b) => scoreReview(b, context) - scoreReview(a, context));
}

export interface ReviewSummary {
  readonly count: number;
  readonly distribution: Readonly<Record<1 | 2 | 3 | 4 | 5, number>>;
  /** Extracts from the most substantial positive (≥4) and critical (≤2) reviews. */
  readonly positives: readonly Review[];
  readonly criticisms: readonly Review[];
}

/** Extractive summary: it only quotes reviews, it never writes new claims. */
export function summarizeReviews(reviews: readonly Review[]): ReviewSummary {
  const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const review of reviews) {
    const star = Math.min(5, Math.max(1, Math.round(review.rating))) as 1 | 2 | 3 | 4 | 5;
    distribution[star] += 1;
  }
  const bySubstance = (a: Review, b: Review) => b.text.length - a.text.length;
  return {
    count: reviews.length,
    distribution,
    positives: reviews
      .filter((r) => r.rating >= 4)
      .sort(bySubstance)
      .slice(0, 2),
    criticisms: reviews
      .filter((r) => r.rating <= 2)
      .sort(bySubstance)
      .slice(0, 2),
  };
}
