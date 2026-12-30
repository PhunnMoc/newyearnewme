import type { YearlyGoal } from "@/types/domain";
import { getIsoWeekInfo, getWeeksInIsoYear } from "./isoWeek";

export interface YearTimeProgress {
  percent: number; // 0..100 integer
  isoWeek: number;
  totalWeeks: number;
}

export interface GoalCompletionSummary {
  completed: number;
  total: number;
  percent: number; // 0..100 integer
}

/**
 * Calculates percentage of the selected year elapsed relative to `now`.
 * Past years -> 100%, future years -> 0%.
 */
export function calculateYearTimeProgress(
  year: number,
  now: Date = new Date()
): YearTimeProgress {
  const totalWeeks = getWeeksInIsoYear(year);
  const currentYear = now.getFullYear();

  if (year < currentYear) {
    return { percent: 100, isoWeek: totalWeeks, totalWeeks };
  }
  if (year > currentYear) {
    return { percent: 0, isoWeek: 0, totalWeeks };
  }

  const start = new Date(year, 0, 1).getTime();
  const end = new Date(year + 1, 0, 1).getTime();
  const elapsed = Math.max(0, Math.min(end - start, now.getTime() - start));
  const percent = Math.round((elapsed / (end - start)) * 100);
  const isoInfo = getIsoWeekInfo(now);
  const isoWeek = isoInfo.isoYear === year ? isoInfo.isoWeek : totalWeeks;

  return { percent, isoWeek, totalWeeks };
}

/**
 * Computes overall completion ratio for goals in a year (all goals equal weight).
 * Returns 0% safely when there are no goals.
 */
export function calculateGoalCompletion(
  goals: YearlyGoal[]
): GoalCompletionSummary {
  const total = goals.length;
  if (total === 0) {
    return { completed: 0, total: 0, percent: 0 };
  }
  const completed = goals.filter((g) => g.status === "done").length;
  const percent = Math.round((completed / total) * 100);
  return { completed, total, percent };
}

/**
 * Rolls over a goal to the next month without creating duplicate records.
 * Preserves the original `rolledFromMonth` if already rolled over once.
 * Month 12 rolls over to month 1 of year + 1.
 */
export function rollOverGoal(goal: YearlyGoal): YearlyGoal {
  const isDecember = goal.month === 12;
  return {
    ...goal,
    year: isDecember ? goal.year + 1 : goal.year,
    month: isDecember ? 1 : goal.month + 1,
    rolledFromMonth: goal.rolledFromMonth ?? goal.month,
    status: goal.status === "done" ? "done" : "todo",
  };
}
