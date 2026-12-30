/**
 * Shared domain types for all 8 Cloud Firestore collections under `users/{uid}/...`
 * Mirrors `docs/TECH_SPEC.md` Section 3.
 */

export type TimestampLike = Date | { toDate(): Date } | string | number;

export type PastelColor = "blue" | "green" | "amber" | "coral" | "lavender";

export type GoalCategory = "study" | "health" | "saving" | "other";
export type GoalStatus = "todo" | "in_progress" | "done";

export type KanbanColumn = "planned" | "learning" | "reviewing" | "mastered";
export type StudyOutputType = "summary" | "mini_project" | "demo";
export type InboxStatus = "pending" | "converted" | "dismissed";

export type SavingRank = "none" | "bronze" | "silver" | "gold" | "diamond";

export interface FixedExpenseItem {
  id: string;
  name: string;
  amount: number; // VND >= 0
}

export interface SavingRankThresholds {
  bronze: number; // default: 10_000_000
  silver: number; // default: 15_000_000
  gold: number; // default: 20_000_000
  diamond: number; // default: 30_000_000
}

export interface WeightGoal {
  startKg: number;
  targetKg: number;
  targetYear: number;
  targetMonth: number; // 1..12
}

export interface GoogleCalendarSettings {
  calendarId: string;
  calendarName: string; // default: "Yearly Study Plan"
  lastSyncedAt?: TimestampLike;
}

/** 3.1. users/{uid}/settings/general */
export interface UserSettings {
  weekStartDay: "MON";
  studyWipLimit: number; // default: 3
  fixedExpenses: FixedExpenseItem[];
  savingRanks: SavingRankThresholds;
  weightGoal: WeightGoal;
  googleCalendar?: GoogleCalendarSettings;
  updatedAt?: TimestampLike;
}

/** 3.2. users/{uid}/goals/{goalId} */
export interface YearlyGoal {
  id: string;
  year: number;
  month: number; // 1..12
  title: string;
  category: GoalCategory;
  status: GoalStatus;
  rolledFromMonth?: number; // 1..12
  linkedStudyCardId?: string;
  order: number;
  createdAt?: TimestampLike;
  updatedAt?: TimestampLike;
}

/** 3.3. users/{uid}/studyFolders/{folderId} */
export interface StudyFolder {
  id: string;
  name: string;
  color: PastelColor;
  order: number;
  createdAt?: TimestampLike;
}

export interface StudyChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface StudyLink {
  title: string;
  url: string;
}

/** 3.4. users/{uid}/studyCards/{cardId} */
export interface StudyCard {
  id: string;
  folderId: string;
  title: string;
  column: KanbanColumn;
  estimatedMinutes: number;
  checklist: StudyChecklistItem[];
  links: StudyLink[];
  outputType: StudyOutputType;
  outputNote: string; // required non-empty when column === 'mastered'
  targetWeekKey?: string; // e.g. "2026-W23"
  masteredAt?: TimestampLike;
  nextReviewAt?: TimestampLike;
  reviewIntervalDays?: 30 | 60;
  pinnedGoalId?: string;
  pinnedYear?: number;
  pinnedMonth?: number; // 1..12
  order: number;
  createdAt?: TimestampLike;
  updatedAt?: TimestampLike;
}

/** 3.5. users/{uid}/studyInbox/{itemId} */
export interface StudyInboxItem {
  id: string;
  content: string;
  source: "android" | "web";
  status: InboxStatus;
  convertedCardId?: string;
  createdAt?: TimestampLike;
  updatedAt?: TimestampLike;
}

/** 3.6. users/{uid}/studySessions/{sessionId} (Weekly Research — All-day) */
export interface StudySession {
  id: string;
  cardId: string;
  cardTitleSnapshot: string;
  folderColorSnapshot: PastelColor;
  weekKey: string; // ISO week "YYYY-Www"
  date: string; // "YYYY-MM-DD"
  isCompleted: boolean;
  googleEventId?: string;
  updatedAt?: TimestampLike;
}

/** 3.7. users/{uid}/weeklyHealth/{year}-W{ww} */
export interface WeeklyHealthLog {
  weekKey: string; // "YYYY-Www"
  year: number;
  isoWeek: number; // 1..53
  gymCount: number; // >= 0 (target >= 3)
  eatingOutCount: number; // >= 0 (target <= 1)
  weightKg?: number;
  isFrozen: boolean;
  hasCheckedIn: boolean;
  updatedAt?: TimestampLike;
}

/** 3.8. users/{uid}/monthlySavings/{year}-{mm} */
export interface MonthlySavingLog {
  monthKey: string; // "YYYY-MM"
  year: number;
  month: number; // 1..12
  income: number;
  fixedExpensesSnapshot: FixedExpenseItem[];
  fixedExpensesTotal: number;
  otherExpenses: number;
  savedAmount: number;
  standardThresholdSnapshot: number;
  rankSnapshot: SavingRank;
  updatedAt?: TimestampLike;
}

export const DEFAULT_SAVING_RANKS: SavingRankThresholds = {
  bronze: 10_000_000,
  silver: 15_000_000,
  gold: 20_000_000,
  diamond: 30_000_000,
};

export const DEFAULT_USER_SETTINGS: UserSettings = {
  weekStartDay: "MON",
  studyWipLimit: 3,
  fixedExpenses: [],
  savingRanks: DEFAULT_SAVING_RANKS,
  weightGoal: {
    startKg: 68,
    targetKg: 65,
    targetYear: 2026,
    targetMonth: 12,
  },
};
