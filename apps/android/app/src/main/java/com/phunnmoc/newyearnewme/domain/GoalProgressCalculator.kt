package com.phunnmoc.newyearnewme.domain

import java.time.LocalDate
import kotlin.math.roundToInt

data class YearTimeProgress(
    val percent: Int,
    val isoWeek: Int,
    val totalWeeks: Int,
)

data class GoalCompletionSummary(
    val completed: Int,
    val total: Int,
    val percent: Int,
)

object GoalProgressCalculator {
    fun yearTimeProgress(year: Int, today: LocalDate = LocalDate.now()): YearTimeProgress {
        val totalWeeks = IsoWeek.weeksInIsoYear(year)
        if (year < today.year) {
            return YearTimeProgress(percent = 100, isoWeek = totalWeeks, totalWeeks = totalWeeks)
        }
        if (year > today.year) {
            return YearTimeProgress(percent = 0, isoWeek = 0, totalWeeks = totalWeeks)
        }
        val daysInYear = if (today.isLeapYear) 366.0 else 365.0
        val percent = (((today.dayOfYear - 1).coerceAtLeast(0)) / daysInYear * 100.0)
            .roundToInt()
            .coerceIn(0, 100)
        val isoInfo = IsoWeek.fromDate(today)
        val isoWeek = if (isoInfo.isoYear == year) isoInfo.isoWeek else totalWeeks
        return YearTimeProgress(percent = percent, isoWeek = isoWeek, totalWeeks = totalWeeks)
    }

    fun goalCompletion(goals: List<YearlyGoal>): GoalCompletionSummary {
        if (goals.isEmpty()) return GoalCompletionSummary(0, 0, 0)
        val completed = goals.count { it.status == GoalStatus.DONE }
        val percent = ((completed.toDouble() / goals.size) * 100.0).roundToInt()
        return GoalCompletionSummary(completed = completed, total = goals.size, percent = percent)
    }

    fun rollOver(goal: YearlyGoal): YearlyGoal {
        val isDecember = goal.month == 12
        return goal.copy(
            year = if (isDecember) goal.year + 1 else goal.year,
            month = if (isDecember) 1 else goal.month + 1,
            rolledFromMonth = goal.rolledFromMonth ?: goal.month,
            status = if (goal.status == GoalStatus.DONE) GoalStatus.DONE else GoalStatus.TODO,
        )
    }
}
