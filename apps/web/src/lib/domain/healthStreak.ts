import type { WeeklyHealthLog } from "@/types/domain";
import { getPreviousIsoWeekKey } from "./isoWeek";

export const GYM_WEEKLY_TARGET = 3;
export const EATING_OUT_WEEKLY_LIMIT = 1;

export interface HealthStreaks {
  gymStreak: number;
  cleanEatingStreak: number;
}

/**
 * Computes derived Gym & Clean Eating streaks strictly from weekly logs.
 * Rules (docs/TECH_SPEC.md Section 4.1):
 * - Walk backwards starting from the most recently completed week (before currentWeekKey).
 * - Gym Streak: consecutive weeks with gymCount >= 3; isFrozen skips without breaking or incrementing;
 *   if current week already has gymCount >= 3, add +1.
 * - Clean Eating Streak: if current week has eatingOutCount > 1 (and not frozen), immediately return 0.
 *   Otherwise walk backwards counting consecutive weeks with hasCheckedIn === true && eatingOutCount <= 1;
 *   isFrozen skips without breaking or incrementing; missing log or unconfirmed week stops the streak.
 */
export function calculateHealthStreaks(
  logs: WeeklyHealthLog[],
  currentWeekKey: string,
  maxLookbackWeeks = 104
): HealthStreaks {
  const byWeek = new Map<string, WeeklyHealthLog>();
  for (const log of logs) {
    byWeek.set(log.weekKey, log);
  }

  const currentLog = byWeek.get(currentWeekKey);

  // 1. Gym Streak
  let gymStreak = 0;
  let cursor = getPreviousIsoWeekKey(currentWeekKey);
  for (let i = 0; i < maxLookbackWeeks; i++) {
    const log = byWeek.get(cursor);
    if (!log) break;
    if (log.isFrozen) {
      cursor = getPreviousIsoWeekKey(cursor);
      continue;
    }
    if (log.gymCount >= GYM_WEEKLY_TARGET) {
      gymStreak += 1;
      cursor = getPreviousIsoWeekKey(cursor);
    } else {
      break;
    }
  }
  if (currentLog && !currentLog.isFrozen && currentLog.gymCount >= GYM_WEEKLY_TARGET) {
    gymStreak += 1;
  }

  // 2. Clean Eating Streak
  let cleanEatingStreak = 0;
  const bustedThisWeek =
    Boolean(currentLog) &&
    !currentLog!.isFrozen &&
    currentLog!.eatingOutCount > EATING_OUT_WEEKLY_LIMIT;

  if (!bustedThisWeek) {
    cursor = getPreviousIsoWeekKey(currentWeekKey);
    for (let i = 0; i < maxLookbackWeeks; i++) {
      const log = byWeek.get(cursor);
      if (!log) break;
      if (log.isFrozen) {
        cursor = getPreviousIsoWeekKey(cursor);
        continue;
      }
      if (log.hasCheckedIn && log.eatingOutCount <= EATING_OUT_WEEKLY_LIMIT) {
        cleanEatingStreak += 1;
        cursor = getPreviousIsoWeekKey(cursor);
      } else {
        break;
      }
    }
  }

  return { gymStreak, cleanEatingStreak };
}
