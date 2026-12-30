package com.phunnmoc.newyearnewme.domain

data class HealthStreaks(
    val gymStreak: Int,
    val cleanEatingStreak: Int,
)

object HealthStreakCalculator {
    const val GYM_WEEKLY_TARGET = 3
    const val EATING_OUT_WEEKLY_LIMIT = 1

    /**
     * Exact parity with apps/web/src/lib/domain/healthStreak.ts:
     * - Gym Streak: walk backwards from completed week before currentWeekKey counting gymCount >= 3,
     *   skipping isFrozen weeks; add +1 if current week already hit >= 3 (and not frozen).
     * - Clean Eating Streak: 0 immediately if current week eatingOutCount > 1 (and not frozen);
     *   otherwise walk backwards counting hasCheckedIn && eatingOutCount <= 1, skipping isFrozen.
     */
    fun calculate(
        logs: List<WeeklyHealthLog>,
        currentWeekKey: String,
        maxLookbackWeeks: Int = 104,
    ): HealthStreaks {
        val byWeek = logs.associateBy { it.weekKey }
        val currentLog = byWeek[currentWeekKey]

        var gymStreak = 0
        var cursor = IsoWeek.previousWeekKey(currentWeekKey)
        for (i in 0 until maxLookbackWeeks) {
            val log = byWeek[cursor] ?: break
            if (log.isFrozen) {
                cursor = IsoWeek.previousWeekKey(cursor)
                continue
            }
            if (log.gymCount >= GYM_WEEKLY_TARGET) {
                gymStreak += 1
                cursor = IsoWeek.previousWeekKey(cursor)
            } else {
                break
            }
        }
        if (currentLog != null && !currentLog.isFrozen && currentLog.gymCount >= GYM_WEEKLY_TARGET) {
            gymStreak += 1
        }

        var cleanEatingStreak = 0
        val bustedThisWeek = currentLog != null &&
            !currentLog.isFrozen &&
            currentLog.eatingOutCount > EATING_OUT_WEEKLY_LIMIT

        if (!bustedThisWeek) {
            cursor = IsoWeek.previousWeekKey(currentWeekKey)
            for (i in 0 until maxLookbackWeeks) {
                val log = byWeek[cursor] ?: break
                if (log.isFrozen) {
                    cursor = IsoWeek.previousWeekKey(cursor)
                    continue
                }
                if (log.hasCheckedIn && log.eatingOutCount <= EATING_OUT_WEEKLY_LIMIT) {
                    cleanEatingStreak += 1
                    cursor = IsoWeek.previousWeekKey(cursor)
                } else {
                    break
                }
            }
        }

        return HealthStreaks(gymStreak = gymStreak, cleanEatingStreak = cleanEatingStreak)
    }
}
