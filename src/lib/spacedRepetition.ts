import type { ConfidenceRating, ReviewState } from '../types';
import { addDaysToKey, todayDateKey } from './date';

export const CONFIDENCE_OPTIONS: Array<{
  rating: ConfidenceRating;
  label: string;
  keyHint: string;
  short: string;
}> = [
  { rating: 'again', label: 'Again', keyHint: '1', short: 'Again' },
  { rating: 'hard', label: 'Hard', keyHint: '2', short: 'Hard' },
  { rating: 'good', label: 'Good', keyHint: '3', short: 'Good' },
  { rating: 'easy', label: 'Easy', keyHint: '4', short: 'Easy' },
];

/**
 * SM-2 spaced repetition scheduler tailored for interview prep.
 * Produces clean, intuitive review intervals:
 *  - Again: 1d (reset repetitions, lower ease)
 *  - Hard:  2d first time, else max(1, round(interval * 1.2))
 *  - Good:  3d -> 7d -> round(interval * ease)
 *  - Easy:  7d -> 14d -> round(interval * ease * 1.3)
 */
export function scheduleReview(
  prev: ReviewState | undefined,
  rating: ConfidenceRating,
  todayKey: string = todayDateKey()
): ReviewState {
  const prevEase = prev?.easeFactor ?? 2.5;
  const prevReps = prev?.repetitions ?? 0;
  const prevInterval = prev?.intervalDays ?? 0;

  let intervalDays: number;
  let repetitions: number;
  let easeFactor: number;

  switch (rating) {
    case 'again':
      repetitions = 0;
      intervalDays = 1;
      easeFactor = Math.max(1.3, Number((prevEase - 0.2).toFixed(2)));
      break;
    case 'hard':
      repetitions = Math.max(1, prevReps);
      intervalDays = prevInterval > 0 ? Math.max(1, Math.round(prevInterval * 1.2)) : 2;
      easeFactor = Math.max(1.3, Number((prevEase - 0.15).toFixed(2)));
      break;
    case 'good':
      repetitions = prevReps + 1;
      if (prevReps === 0) intervalDays = 3;
      else if (prevReps === 1) intervalDays = 7;
      else intervalDays = Math.max(prevInterval + 1, Math.round(prevInterval * prevEase));
      easeFactor = prevEase;
      break;
    case 'easy':
      repetitions = prevReps + 1;
      if (prevReps === 0) intervalDays = 7;
      else if (prevReps === 1) intervalDays = 14;
      else intervalDays = Math.max(prevInterval + 2, Math.round(prevInterval * prevEase * 1.3));
      easeFactor = Math.min(3.0, Number((prevEase + 0.15).toFixed(2)));
      break;
  }

  // Cap at 120 days so interview prep items always resurface before placement season ends
  intervalDays = Math.min(120, Math.max(1, intervalDays));

  return {
    rating,
    intervalDays,
    easeFactor,
    repetitions,
    lastReviewed: todayKey,
    nextReview: addDaysToKey(todayKey, intervalDays),
  };
}

export function previewNextInterval(prev: ReviewState | undefined, rating: ConfidenceRating): string {
  const next = scheduleReview(prev, rating);
  return formatIntervalCompact(next.intervalDays);
}

export function formatIntervalCompact(days: number): string {
  if (days < 14) return `${days}d`;
  if (days < 60) return `${Math.round(days / 7)}w`;
  return `${Math.round(days / 30)}mo`;
}

export function isReviewDue(review: ReviewState | undefined, todayKey: string = todayDateKey()): boolean {
  if (!review || !review.nextReview) return false;
  return review.nextReview <= todayKey;
}

export function daysBetweenKeys(fromKey: string, toKey: string): number {
  const [y1, m1, d1] = fromKey.split('-').map(Number);
  const [y2, m2, d2] = toKey.split('-').map(Number);
  const t1 = Date.UTC(y1, (m1 || 1) - 1, d1 || 1);
  const t2 = Date.UTC(y2, (m2 || 1) - 1, d2 || 1);
  return Math.round((t2 - t1) / 86400000);
}

export function formatDueLabel(review: ReviewState, todayKey: string = todayDateKey()): string {
  const diff = daysBetweenKeys(todayKey, review.nextReview);
  if (diff < 0) return `Overdue ${Math.abs(diff)}d`;
  if (diff === 0) return 'Due today';
  if (diff === 1) return 'Tomorrow';
  return `In ${formatIntervalCompact(diff)}`;
}

export function getDueReviewIds(
  reviews: Record<string, ReviewState> | undefined,
  todayKey: string = todayDateKey()
): string[] {
  if (!reviews) return [];
  return Object.entries(reviews)
    .filter(([, rev]) => isReviewDue(rev, todayKey))
    .sort(([, a], [, b]) => {
      // Most overdue first, then lowest ease / 'again' first
      if (a.nextReview !== b.nextReview) return a.nextReview.localeCompare(b.nextReview);
      return a.easeFactor - b.easeFactor;
    })
    .map(([id]) => id);
}
