import { describe, expect, it } from "vitest";
import {
  calculateGoalCompletion,
  calculateHealthStreaks,
  calculateSavedAmount,
  calculateSavingRank,
  calculateSavingYearSummary,
  calculateStandardProgressPercent,
  calculateYearTimeProgress,
  computeNextReviewSchedule,
  getIsoWeekDates,
  getIsoWeekInfo,
  getPreviousIsoWeekKey,
  getWeeksInIsoYear,
  isReviewDue,
  rollOverGoal,
} from "./index";
import type {
  MonthlySavingLog,
  StudyCard,
  WeeklyHealthLog,
  YearlyGoal,
} from "@/types/domain";

function makeHealthLog(
  weekKey: string,
  overrides: Partial<WeeklyHealthLog> = {}
): WeeklyHealthLog {
  const [y, w] = weekKey.split("-W");
  return {
    weekKey,
    year: Number(y),
    isoWeek: Number(w),
    gymCount: 0,
    eatingOutCount: 0,
    isFrozen: false,
    hasCheckedIn: true,
    ...overrides,
  };
}

describe("isoWeek", () => {
  it("computes ISO week across year boundaries (53-week year 2026 -> 2027)", () => {
    // 2026 has 53 ISO weeks (starts on Thursday)
    expect(getWeeksInIsoYear(2026)).toBe(53);
    expect(getIsoWeekInfo(new Date(2026, 11, 30)).weekKey).toBe("2026-W53");
    expect(getPreviousIsoWeekKey("2027-W01")).toBe("2026-W53");
    expect(getPreviousIsoWeekKey("2026-W01")).toBe("2025-W52");
  });

  it("returns 7 Mon..Sun dates for a given ISO week", () => {
    const dates = getIsoWeekDates("2026-W23");
    expect(dates).toHaveLength(7);
    expect(dates[0]).toBe("2026-06-01");
    expect(dates[6]).toBe("2026-06-07");
  });
});

describe("healthStreak", () => {
  it("counts consecutive gym weeks (>=3, allows 4/3) and skips frozen weeks without breaking or adding", () => {
    const logs: WeeklyHealthLog[] = [
      makeHealthLog("2026-W19", { gymCount: 2 }), // stops here
      makeHealthLog("2026-W20", { gymCount: 4 }), // +1
      makeHealthLog("2026-W21", { gymCount: 0, isFrozen: true }), // skipped
      makeHealthLog("2026-W22", { gymCount: 3 }), // +1
      makeHealthLog("2026-W23", { gymCount: 1 }), // current week in progress -> doesn't break
    ];
    expect(calculateHealthStreaks(logs, "2026-W23").gymStreak).toBe(2);

    // Once current week hits 3, streak increments to 3
    logs[4].gymCount = 3;
    expect(calculateHealthStreaks(logs, "2026-W23").gymStreak).toBe(3);
  });

  it("prevents phantom clean eating streak on unconfirmed weeks and recovers when mistake is undone", () => {
    const logs: WeeklyHealthLog[] = [
      makeHealthLog("2026-W20", { eatingOutCount: 0, hasCheckedIn: false }), // unconfirmed -> stops
      makeHealthLog("2026-W21", { eatingOutCount: 1, hasCheckedIn: true }), // +1
      makeHealthLog("2026-W22", { eatingOutCount: 0, hasCheckedIn: true }), // +1
      makeHealthLog("2026-W23", { eatingOutCount: 2, hasCheckedIn: true }), // busted this week -> 0
    ];
    expect(calculateHealthStreaks(logs, "2026-W23").cleanEatingStreak).toBe(0);

    // User undoes accidental +1 back to 1/1 -> streak recovers to 2
    logs[3].eatingOutCount = 1;
    expect(calculateHealthStreaks(logs, "2026-W23").cleanEatingStreak).toBe(2);
  });

  it("handles year boundary W01 -> W53 seamlessly", () => {
    const logs: WeeklyHealthLog[] = [
      makeHealthLog("2026-W52", { gymCount: 3, eatingOutCount: 0 }),
      makeHealthLog("2026-W53", { gymCount: 3, eatingOutCount: 1 }),
      makeHealthLog("2027-W01", { gymCount: 3, eatingOutCount: 0 }),
    ];
    const result = calculateHealthStreaks(logs, "2027-W01");
    expect(result.gymStreak).toBe(3);
    expect(result.cleanEatingStreak).toBe(2);
  });
});

describe("goalProgress", () => {
  it("handles empty goals safely without NaN", () => {
    expect(calculateGoalCompletion([])).toEqual({
      completed: 0,
      total: 0,
      percent: 0,
    });
  });

  it("calculates goal completion and year time progress accurately", () => {
    const goals: YearlyGoal[] = [
      { id: "1", year: 2026, month: 1, title: "A", category: "study", status: "done", order: 0 },
      { id: "2", year: 2026, month: 2, title: "B", category: "health", status: "in_progress", order: 0 },
      { id: "3", year: 2026, month: 3, title: "C", category: "saving", status: "done", order: 0 },
    ];
    expect(calculateGoalCompletion(goals)).toEqual({
      completed: 2,
      total: 3,
      percent: 67,
    });

    expect(calculateYearTimeProgress(2025, new Date(2026, 5, 1)).percent).toBe(100);
    expect(calculateYearTimeProgress(2027, new Date(2026, 5, 1)).percent).toBe(0);
  });

  it("rolls over goal to next month preserving original rolledFromMonth and handles Dec -> Jan", () => {
    const g: YearlyGoal = {
      id: "g1",
      year: 2026,
      month: 3,
      title: "IELTS 7.5",
      category: "study",
      status: "in_progress",
      order: 1,
    };
    const r1 = rollOverGoal(g);
    expect(r1.month).toBe(4);
    expect(r1.year).toBe(2026);
    expect(r1.rolledFromMonth).toBe(3);

    const r2 = rollOverGoal(r1);
    expect(r2.month).toBe(5);
    expect(r2.rolledFromMonth).toBe(3); // preserved original month

    const dec: YearlyGoal = { ...g, month: 12 };
    const nextYear = rollOverGoal(dec);
    expect(nextYear.year).toBe(2027);
    expect(nextYear.month).toBe(1);
    expect(nextYear.rolledFromMonth).toBe(12);
  });
});

describe("savingRank", () => {
  it("classifies 5 ranks and clamps progress % at 0% for negative savings", () => {
    expect(calculateSavedAmount(25_000_000, 10_000_000, 5_000_000)).toBe(10_000_000);
    expect(calculateSavingRank(-2_000_000)).toBe("none");
    expect(calculateSavingRank(9_999_999)).toBe("none");
    expect(calculateSavingRank(10_000_000)).toBe("bronze");
    expect(calculateSavingRank(15_000_000)).toBe("silver");
    expect(calculateSavingRank(20_000_000)).toBe("gold");
    expect(calculateSavingRank(30_000_000)).toBe("diamond");

    expect(calculateStandardProgressPercent(-5_000_000, 10_000_000)).toBe(0);
    expect(calculateStandardProgressPercent(7_500_000, 10_000_000)).toBe(75);
    expect(calculateStandardProgressPercent(25_000_000, 10_000_000)).toBe(100);
  });

  it("summarizes year savings using each month's snapshot threshold", () => {
    const logs: MonthlySavingLog[] = [
      {
        monthKey: "2026-01",
        year: 2026,
        month: 1,
        income: 20_000_000,
        fixedExpensesSnapshot: [],
        fixedExpensesTotal: 8_000_000,
        otherExpenses: 4_000_000,
        savedAmount: 8_000_000,
        standardThresholdSnapshot: 10_000_000,
        rankSnapshot: "none",
      },
      {
        monthKey: "2026-02",
        year: 2026,
        month: 2,
        income: 25_000_000,
        fixedExpensesSnapshot: [],
        fixedExpensesTotal: 8_000_000,
        otherExpenses: 5_000_000,
        savedAmount: 12_000_000,
        standardThresholdSnapshot: 10_000_000,
        rankSnapshot: "bronze",
      },
      {
        monthKey: "2026-03",
        year: 2026,
        month: 3,
        income: 32_000_000,
        fixedExpensesSnapshot: [],
        fixedExpensesTotal: 8_000_000,
        otherExpenses: 2_000_000,
        savedAmount: 22_000_000,
        standardThresholdSnapshot: 10_000_000,
        rankSnapshot: "gold",
      },
    ];
    expect(calculateSavingYearSummary(logs)).toEqual({
      totalSaved: 42_000_000,
      standardMonthsCount: 2,
      currentStandardStreak: 2,
    });
  });
});

describe("reviewQueue", () => {
  it("schedules 30d first then 60d and detects due mastered cards", () => {
    const now = new Date("2026-06-01T00:00:00Z");
    const first = computeNextReviewSchedule(now);
    expect(first.reviewIntervalDays).toBe(30);
    expect(first.nextReviewAt.toISOString()).toBe("2026-07-01T00:00:00.000Z");

    const second = computeNextReviewSchedule(first.nextReviewAt, 30);
    expect(second.reviewIntervalDays).toBe(60);

    const card: StudyCard = {
      id: "c1",
      folderId: "f1",
      title: "System Design",
      column: "mastered",
      estimatedMinutes: 60,
      checklist: [],
      links: [],
      outputType: "summary",
      outputNote: "5 key takeaways",
      nextReviewAt: first.nextReviewAt,
      reviewIntervalDays: 30,
      order: 0,
    };
    expect(isReviewDue(card, new Date("2026-06-15T00:00:00Z"))).toBe(false);
    expect(isReviewDue(card, new Date("2026-07-01T00:00:00Z"))).toBe(true);
  });
});
