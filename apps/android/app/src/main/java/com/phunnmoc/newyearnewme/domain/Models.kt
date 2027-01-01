package com.phunnmoc.newyearnewme.domain

import kotlinx.serialization.Serializable

@Serializable
enum class GoalCategory { STUDY, HEALTH, SAVING, OTHER }

@Serializable
enum class GoalStatus { TODO, IN_PROGRESS, DONE }

@Serializable
enum class KanbanColumn { PLANNED, LEARNING, REVIEWING, MASTERED }

@Serializable
enum class StudyOutputType { SUMMARY, MINI_PROJECT, DEMO }

@Serializable
enum class InboxStatus { PENDING, CONVERTED, DISMISSED }

@Serializable
enum class SavingRank { NONE, BRONZE, SILVER, GOLD, DIAMOND }

@Serializable
data class FixedExpenseItem(
    val id: String,
    val name: String,
    val amount: Long,
)

@Serializable
data class SavingRankThresholds(
    val bronze: Long = 10_000_000L,
    val silver: Long = 15_000_000L,
    val gold: Long = 20_000_000L,
    val diamond: Long = 30_000_000L,
)

@Serializable
data class WeightGoal(
    val startKg: Double = 68.0,
    val targetKg: Double = 65.0,
    val targetYear: Int = 2026,
    val targetMonth: Int = 12,
)

@Serializable
data class UserSettings(
    val weekStartDay: String = "MON",
    val studyWipLimit: Int = 3,
    val fixedExpenses: List<FixedExpenseItem> = emptyList(),
    val savingRanks: SavingRankThresholds = SavingRankThresholds(),
    val weightGoal: WeightGoal = WeightGoal(),
)

@Serializable
data class YearlyGoal(
    val id: String,
    val year: Int,
    val month: Int,
    val title: String,
    val category: GoalCategory,
    val status: GoalStatus,
    val rolledFromMonth: Int? = null,
    val linkedStudyCardId: String? = null,
    val order: Int = 0,
)

@Serializable
data class StudyCard(
    val id: String,
    val folderId: String,
    val title: String,
    val column: KanbanColumn,
    val estimatedMinutes: Int = 60,
    val outputType: StudyOutputType = StudyOutputType.SUMMARY,
    val outputNote: String = "",
    val masteredAtEpochMs: Long? = null,
    val nextReviewAtEpochMs: Long? = null,
    val reviewIntervalDays: Int? = null,
    val pinnedGoalId: String? = null,
    val order: Int = 0,
)

@Serializable
data class StudyInboxItem(
    val id: String,
    val content: String,
    val source: String = "android",
    val status: InboxStatus = InboxStatus.PENDING,
    val convertedCardId: String? = null,
    val createdAtEpochMs: Long = 0L,
)

@Serializable
data class StudySession(
    val id: String,
    val cardId: String,
    val cardTitleSnapshot: String,
    val folderColorSnapshot: String = "blue",
    val weekKey: String,
    val date: String, // YYYY-MM-DD (All-day)
    val isCompleted: Boolean = false,
)

@Serializable
data class WeeklyHealthLog(
    val weekKey: String,
    val year: Int,
    val isoWeek: Int,
    val gymCount: Int = 0,
    val eatingOutCount: Int = 0,
    val weightKg: Double? = null,
    val isFrozen: Boolean = false,
    val hasCheckedIn: Boolean = false,
)

@Serializable
data class MonthlySavingLog(
    val monthKey: String,
    val year: Int,
    val month: Int,
    val income: Long,
    val fixedExpensesSnapshot: List<FixedExpenseItem>,
    val fixedExpensesTotal: Long,
    val otherExpenses: Long,
    val savedAmount: Long,
    val standardThresholdSnapshot: Long,
    val rankSnapshot: SavingRank,
)

@Serializable
data class VariableSavingEntry(
    val id: String,
    val monthKey: String,
    val note: String,
    val deltaMillions: Double,
    val createdAtEpochMs: Long = 0L,
)

