import {
  DEFAULT_SAVING_RANKS,
  type FixedExpenseItem,
  type MonthlySavingLog,
  type SavingRank,
  type SavingRankThresholds,
} from "@/types/domain";

export function calculateFixedExpensesTotal(
  expenses: FixedExpenseItem[]
): number {
  return expenses.reduce((sum, item) => sum + item.amount, 0);
}

export function calculateSavedAmount(
  income: number,
  fixedExpensesTotal: number,
  otherExpenses: number
): number {
  return income - fixedExpensesTotal - otherExpenses;
}

export function calculateSavingRank(
  savedAmount: number,
  thresholds: SavingRankThresholds = DEFAULT_SAVING_RANKS
): SavingRank {
  if (savedAmount >= thresholds.diamond) return "diamond";
  if (savedAmount >= thresholds.gold) return "gold";
  if (savedAmount >= thresholds.silver) return "silver";
  if (savedAmount >= thresholds.bronze) return "bronze";
  return "none";
}

/**
 * Progress percentage toward the standard (bronze) threshold.
 * Clamped to [0, 100] so negative savings display 0% instead of negative %.
 */
export function calculateStandardProgressPercent(
  savedAmount: number,
  standardThreshold: number
): number {
  if (standardThreshold <= 0) return savedAmount > 0 ? 100 : 0;
  if (savedAmount <= 0) return 0;
  return Math.min(100, Math.round((savedAmount / standardThreshold) * 100));
}

export interface SavingYearSummary {
  totalSaved: number;
  standardMonthsCount: number;
  currentStandardStreak: number;
}

/**
 * Summarizes a year's MonthlySavingLog entries using each month's own
 * `standardThresholdSnapshot` so mid-year rank changes don't rewrite history.
 */
export function calculateSavingYearSummary(
  logs: MonthlySavingLog[]
): SavingYearSummary {
  const totalSaved = logs.reduce((sum, l) => sum + l.savedAmount, 0);
  const byMonth = new Map<number, MonthlySavingLog>();
  for (const log of logs) {
    byMonth.set(log.month, log);
  }

  let standardMonthsCount = 0;
  for (const log of logs) {
    if (log.savedAmount >= log.standardThresholdSnapshot) {
      standardMonthsCount += 1;
    }
  }

  // Consecutive standard months ending at the latest checked-in month
  const months = Array.from(byMonth.keys()).sort((a, b) => b - a);
  let currentStandardStreak = 0;
  if (months.length > 0) {
    let expectedMonth = months[0];
    for (const m of months) {
      if (m !== expectedMonth) break;
      const log = byMonth.get(m)!;
      if (log.savedAmount >= log.standardThresholdSnapshot) {
        currentStandardStreak += 1;
        expectedMonth -= 1;
      } else {
        break;
      }
    }
  }

  return {
    totalSaved,
    standardMonthsCount,
    currentStandardStreak,
  };
}
