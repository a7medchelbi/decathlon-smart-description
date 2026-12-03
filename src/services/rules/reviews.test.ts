import { describe, expect, it } from 'vitest';
import { rankReviews, summarizeReviews, type Review } from './reviews.ts';

// Synthetic test input only: never displayed, the dataset has no review texts.
const reviews: Review[] = [
  { id: 'a', rating: 5, text: 'Parfait pour débuter, très confortable.', date: '2026-10-01' },
  {
    id: 'b',
    rating: 2,
    text: 'Géométrie trop longue pour moi en compétition, transmission bruyante.',
    date: '2026-09-01',
    size: 'M',
  },
  { id: 'c', rating: 4, text: 'Bien.', date: '2020-01-01', helpfulCount: 40 },
];
const now = new Date('2026-12-03');

describe('review engine', () => {
  it('ranks reviews by relevance to the reader level and size', () => {
    expect(rankReviews(reviews, { level: 'debutant', now })[0]?.id).toBe('a');
    expect(rankReviews(reviews, { level: 'expert', size: 'M', now })[0]?.id).toBe('b');
  });

  it('summarizes by quoting reviews only', () => {
    const summary = summarizeReviews(reviews);
    expect(summary.distribution).toEqual({ 1: 0, 2: 1, 3: 0, 4: 1, 5: 1 });
    expect(summary.positives.map((r) => r.id)).toEqual(['a', 'c']);
    expect(summary.criticisms.map((r) => r.id)).toEqual(['b']);
  });
});
