package com.phunnmoc.newyearnewme.domain

import kotlin.math.roundToInt

data class SavingYearSummary(
    val totalSaved: Long,
    val standardMonthsCount: Int,
    val currentStandardStreak: Int,
)

object SavingRankCalculator {
    fun fixedExpensesTotal(items: List<FixedExpenseItem>): Long = items.sumOf { it.amount }

    fun savedAmount(income: Long, fixedExpensesTotal: Long, otherExpenses: Long): Long =
        income - fixedExpensesTotal - otherExpenses

    fun rank(
        savedAmount: Long,
        thresholds: SavingRankThresholds = SavingRankThresholds(),
    ): SavingRank = when {
        savedAmount >= thresholds.diamond -> SavingRank.DIAMOND
        savedAmount >= thresholds.gold -> SavingRank.GOLD
        savedAmount >= thresholds.silver -> SavingRank.SILVER
        savedAmount >= thresholds.bronze -> SavingRank.BRONZE
        else -> SavingRank.NONE
    }

    fun standardProgressPercent(savedAmount: Long, standardThreshold: Long): Int {
        if (standardThreshold <= 0L) return if (savedAmount > 0L) 100 else 0
        if (savedAmount <= 0L) return 0
        return ((savedAmount.toDouble() / standardThreshold.toDouble()) * 100.0)
            .roundToInt()
            .coerceIn(0, 100)
    }

    fun yearSummary(logs: List<MonthlySavingLog>): SavingYearSummary {
        val totalSaved = logs.sumOf { it.savedAmount }
        val byMonth = logs.associateBy { it.month }
        val standardMonthsCount = logs.count { it.savedAmount >= it.standardThresholdSnapshot }

        val sortedMonths = byMonth.keys.sortedDescending()
        var currentStandardStreak = 0
        if (sortedMonths.isNotEmpty()) {
            var expectedMonth = sortedMonths.first()
            for (month in sortedMonths) {
                if (month != expectedMonth) break
                val log = byMonth[month] ?: break
                if (log.savedAmount >= log.standardThresholdSnapshot) {
                    currentStandardStreak += 1
                    expectedMonth -= 1
                } else {
                    break
                }
            }
        }

        return SavingYearSummary(
            totalSaved = totalSaved,
            standardMonthsCount = standardMonthsCount,
            currentStandardStreak = currentStandardStreak,
        )
    }

    fun rankLabelVi(rank: SavingRank): String = when (rank) {
        SavingRank.NONE -> "Chưa đạt"
        SavingRank.BRONZE -> "Hạng Đồng"
        SavingRank.SILVER -> "Hạng Bạc"
        SavingRank.GOLD -> "Hạng Vàng"
        SavingRank.DIAMOND -> "Kim Cương"
    }

    fun formatMillions(amountVnd: Long): String {
        val millions = amountVnd / 1_000_000.0
        return if (millions == millions.toLong().toDouble()) {
            "${millions.toLong()}M"
        } else {
            String.format(java.util.Locale.US, "%.1fM", millions)
        }
    }
}
