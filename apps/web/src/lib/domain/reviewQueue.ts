import type { StudyCard, TimestampLike } from "@/types/domain";

const DAY_MS = 86_400_000;

export function toDate(value?: TimestampLike): Date | null {
  if (!value) return null;
  if (value instanceof Date) return value;
  if (typeof value === "object" && "toDate" in value && typeof value.toDate === "function") {
    return value.toDate();
  }
  const parsed = new Date(value as string | number);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export interface ReviewSchedule {
  reviewIntervalDays: 30 | 60;
  nextReviewAt: Date;
}

/**
 * Computes the next spaced-review date for a mastered StudyCard:
 * - First time mastered (undefined): 30 days
 * - After completing 30-day review: 60 days
 * - After completing 60-day review: 60 days
 */
export function computeNextReviewSchedule(
  now: Date,
  currentIntervalDays?: 30 | 60
): ReviewSchedule {
  const nextInterval: 30 | 60 = currentIntervalDays === undefined ? 30 : 60;
  return {
    reviewIntervalDays: nextInterval,
    nextReviewAt: new Date(now.getTime() + nextInterval * DAY_MS),
  };
}

export function isReviewDue(card: StudyCard, now: Date = new Date()): boolean {
  if (card.column !== "mastered") return false;
  const nextReview = toDate(card.nextReviewAt);
  if (!nextReview) return false;
  return nextReview.getTime() <= now.getTime();
}
