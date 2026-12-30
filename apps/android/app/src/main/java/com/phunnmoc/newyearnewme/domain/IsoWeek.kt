package com.phunnmoc.newyearnewme.domain

import java.time.DayOfWeek
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.time.temporal.WeekFields

data class IsoWeekInfo(
    val isoYear: Int,
    val isoWeek: Int,
    val weekKey: String,
)

object IsoWeek {
    private val isoFields = WeekFields.ISO
    private val weekKeyRegex = Regex("^(\\d{4})-W(\\d{2})$")
    private val ymdFormatter = DateTimeFormatter.ISO_LOCAL_DATE

    fun fromDate(date: LocalDate): IsoWeekInfo {
        val isoYear = date.get(isoFields.weekBasedYear())
        val isoWeek = date.get(isoFields.weekOfWeekBasedYear())
        return IsoWeekInfo(isoYear, isoWeek, formatKey(isoYear, isoWeek))
    }

    fun formatKey(isoYear: Int, isoWeek: Int): String =
        "$isoYear-W${isoWeek.toString().padStart(2, '0')}"

    fun weeksInIsoYear(isoYear: Int): Int {
        // Dec 28 is always in the last ISO week of its ISO year
        return LocalDate.of(isoYear, 12, 28).get(isoFields.weekOfWeekBasedYear())
    }

    fun parseKey(weekKey: String): Pair<Int, Int>? {
        val match = weekKeyRegex.matchEntire(weekKey) ?: return null
        val isoYear = match.groupValues[1].toInt()
        val isoWeek = match.groupValues[2].toInt()
        if (isoWeek < 1 || isoWeek > weeksInIsoYear(isoYear)) return null
        return isoYear to isoWeek
    }

    fun previousWeekKey(weekKey: String): String {
        val (isoYear, isoWeek) = parseKey(weekKey)
            ?: throw IllegalArgumentException("Invalid ISO week key: $weekKey")
        return if (isoWeek > 1) {
            formatKey(isoYear, isoWeek - 1)
        } else {
            val prevYear = isoYear - 1
            formatKey(prevYear, weeksInIsoYear(prevYear))
        }
    }

    fun weekDates(weekKey: String): List<String> {
        val (isoYear, isoWeek) = parseKey(weekKey)
            ?: throw IllegalArgumentException("Invalid ISO week key: $weekKey")
        val jan4 = LocalDate.of(isoYear, 1, 4)
        val week1Monday = jan4.with(DayOfWeek.MONDAY)
        val targetMonday = week1Monday.plusWeeks((isoWeek - 1).toLong())
        return (0L..6L).map { targetMonday.plusDays(it).format(ymdFormatter) }
    }
}
