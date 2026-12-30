package com.phunnmoc.newyearnewme.domain

data class ReviewSchedule(
    val reviewIntervalDays: Int,
    val nextReviewAtEpochMs: Long,
)

object ReviewQueueCalculator {
    private const val DAY_MS = 86_400_000L

    fun nextSchedule(nowEpochMs: Long, currentIntervalDays: Int?): ReviewSchedule {
        val nextInterval = if (currentIntervalDays == null) 30 else 60
        return ReviewSchedule(
            reviewIntervalDays = nextInterval,
            nextReviewAtEpochMs = nowEpochMs + nextInterval * DAY_MS,
        )
    }

    fun isDue(card: StudyCard, nowEpochMs: Long): Boolean {
        if (card.column != KanbanColumn.MASTERED) return false
        val nextReview = card.nextReviewAtEpochMs ?: return false
        return nextReview <= nowEpochMs
    }
}
