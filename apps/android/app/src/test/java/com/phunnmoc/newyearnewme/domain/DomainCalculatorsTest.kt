package com.phunnmoc.newyearnewme.domain

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.LocalDate

class DomainCalculatorsTest {

    private fun healthLog(
        weekKey: String,
        gymCount: Int = 0,
        eatingOutCount: Int = 0,
        isFrozen: Boolean = false,
        hasCheckedIn: Boolean = true,
    ): WeeklyHealthLog {
        val parts = weekKey.split("-W")
        return WeeklyHealthLog(
            weekKey = weekKey,
            year = parts[0].toInt(),
            isoWeek = parts[1].toInt(),
            gymCount = gymCount,
            eatingOutCount = eatingOutCount,
            isFrozen = isFrozen,
            hasCheckedIn = hasCheckedIn,
        )
    }

    @Test
    fun isoWeekHandlesYearBoundariesAndDates() {
        assertEquals(53, IsoWeek.weeksInIsoYear(2026))
        assertEquals("2026-W53", IsoWeek.fromDate(LocalDate.of(2026, 12, 30)).weekKey)
        assertEquals("2026-W53", IsoWeek.previousWeekKey("2027-W01"))
        assertEquals("2025-W52", IsoWeek.previousWeekKey("2026-W01"))

        val dates = IsoWeek.weekDates("2026-W23")
        assertEquals(7, dates.size)
        assertEquals("2026-06-01", dates.first())
        assertEquals("2026-06-07", dates.last())
    }

    @Test
    fun gymStreakAllowsExceedingTargetAndSkipsFrozenWeeks() {
        val logs = mutableListOf(
            healthLog("2026-W19", gymCount = 2),
            healthLog("2026-W20", gymCount = 4),
            healthLog("2026-W21", gymCount = 0, isFrozen = true),
            healthLog("2026-W22", gymCount = 3),
            healthLog("2026-W23", gymCount = 1),
        )
        assertEquals(2, HealthStreakCalculator.calculate(logs, "2026-W23").gymStreak)

        logs[4] = logs[4].copy(gymCount = 3)
        assertEquals(3, HealthStreakCalculator.calculate(logs, "2026-W23").gymStreak)
    }

    @Test
    fun cleanEatingStreakGuardsUnconfirmedWeeksAndRecoversOnUndo() {
        val logs = mutableListOf(
            healthLog("2026-W20", eatingOutCount = 0, hasCheckedIn = false),
            healthLog("2026-W21", eatingOutCount = 1, hasCheckedIn = true),
            healthLog("2026-W22", eatingOutCount = 0, hasCheckedIn = true),
            healthLog("2026-W23", eatingOutCount = 2, hasCheckedIn = true),
        )
        assertEquals(0, HealthStreakCalculator.calculate(logs, "2026-W23").cleanEatingStreak)

        logs[3] = logs[3].copy(eatingOutCount = 1)
        assertEquals(2, HealthStreakCalculator.calculate(logs, "2026-W23").cleanEatingStreak)
    }

    @Test
    fun streaksCrossYearBoundaryFromW01ToW53() {
        val logs = listOf(
            healthLog("2026-W52", gymCount = 3, eatingOutCount = 0),
            healthLog("2026-W53", gymCount = 3, eatingOutCount = 1),
            healthLog("2027-W01", gymCount = 3, eatingOutCount = 0),
        )
        val result = HealthStreakCalculator.calculate(logs, "2027-W01")
        assertEquals(3, result.gymStreak)
        assertEquals(2, result.cleanEatingStreak)
    }

    @Test
    fun goalProgressAndRollOverMatchWebRules() {
        assertEquals(GoalCompletionSummary(0, 0, 0), GoalProgressCalculator.goalCompletion(emptyList()))

        val goals = listOf(
            YearlyGoal("1", 2026, 1, "A", GoalCategory.STUDY, GoalStatus.DONE),
            YearlyGoal("2", 2026, 2, "B", GoalCategory.HEALTH, GoalStatus.IN_PROGRESS),
            YearlyGoal("3", 2026, 3, "C", GoalCategory.SAVING, GoalStatus.DONE),
        )
        assertEquals(GoalCompletionSummary(2, 3, 67), GoalProgressCalculator.goalCompletion(goals))
        assertEquals(100, GoalProgressCalculator.yearTimeProgress(2025, LocalDate.of(2026, 6, 1)).percent)
        assertEquals(0, GoalProgressCalculator.yearTimeProgress(2027, LocalDate.of(2026, 6, 1)).percent)

        val rolled1 = GoalProgressCalculator.rollOver(goals[1].copy(month = 3))
        assertEquals(4, rolled1.month)
        assertEquals(3, rolled1.rolledFromMonth)

        val rolled2 = GoalProgressCalculator.rollOver(rolled1)
        assertEquals(5, rolled2.month)
        assertEquals(3, rolled2.rolledFromMonth)

        val rolledDec = GoalProgressCalculator.rollOver(goals[1].copy(month = 12))
        assertEquals(2027, rolledDec.year)
        assertEquals(1, rolledDec.month)
        assertEquals(12, rolledDec.rolledFromMonth)
    }

    @Test
    fun savingRankClampsNegativeAndSummarizesSnapshots() {
        assertEquals(10_000_000L, SavingRankCalculator.savedAmount(25_000_000L, 10_000_000L, 5_000_000L))
        assertEquals(SavingRank.NONE, SavingRankCalculator.rank(-2_000_000L))
        assertEquals(SavingRank.BRONZE, SavingRankCalculator.rank(10_000_000L))
        assertEquals(SavingRank.SILVER, SavingRankCalculator.rank(15_000_000L))
        assertEquals(SavingRank.GOLD, SavingRankCalculator.rank(20_000_000L))
        assertEquals(SavingRank.DIAMOND, SavingRankCalculator.rank(30_000_000L))
        assertEquals(0, SavingRankCalculator.standardProgressPercent(-5_000_000L, 10_000_000L))
        assertEquals(75, SavingRankCalculator.standardProgressPercent(7_500_000L, 10_000_000L))

        val logs = listOf(
            MonthlySavingLog("2026-01", 2026, 1, 20_000_000L, emptyList(), 8_000_000L, 4_000_000L, 8_000_000L, 10_000_000L, SavingRank.NONE),
            MonthlySavingLog("2026-02", 2026, 2, 25_000_000L, emptyList(), 8_000_000L, 5_000_000L, 12_000_000L, 10_000_000L, SavingRank.BRONZE),
            MonthlySavingLog("2026-03", 2026, 3, 32_000_000L, emptyList(), 8_000_000L, 2_000_000L, 22_000_000L, 10_000_000L, SavingRank.GOLD),
        )
        assertEquals(SavingYearSummary(42_000_000L, 2, 2), SavingRankCalculator.yearSummary(logs))
    }

    @Test
    fun reviewQueueSchedules30Then60Days() {
        val t0 = 1_780_272_000_000L // 2026-06-01T00:00:00Z
        val first = ReviewQueueCalculator.nextSchedule(t0, null)
        assertEquals(30, first.reviewIntervalDays)

        val second = ReviewQueueCalculator.nextSchedule(first.nextReviewAtEpochMs, first.reviewIntervalDays)
        assertEquals(60, second.reviewIntervalDays)

        val card = StudyCard(
            id = "c1",
            folderId = "f1",
            title = "System Design",
            column = KanbanColumn.MASTERED,
            nextReviewAtEpochMs = first.nextReviewAtEpochMs,
            reviewIntervalDays = 30,
        )
        assertFalse(ReviewQueueCalculator.isDue(card, t0 + 10 * 86_400_000L))
        assertTrue(ReviewQueueCalculator.isDue(card, first.nextReviewAtEpochMs))
    }
}
