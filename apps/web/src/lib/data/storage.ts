import {
  DEFAULT_USER_SETTINGS,
  type MonthlySavingLog,
  type StudyCard,
  type StudyFolder,
  type StudyInboxItem,
  type StudySession,
  type UserSettings,
  type WeeklyHealthLog,
  type YearlyGoal,
} from "@/types/domain";
import { getPreviousIsoWeekKey, parseIsoWeekKey } from "@/lib/domain";

export const COLLECTIONS = {
  settings: "settings",
  goals: "goals",
  studyFolders: "studyFolders",
  studyCards: "studyCards",
  studyInbox: "studyInbox",
  studySessions: "studySessions",
  weeklyHealth: "weeklyHealth",
  monthlySavings: "monthlySavings",
} as const;

export const LOCAL_KEYS = {
  settings: "chronicle_v1_settings",
  goals: "chronicle_v1_goals",
  studyFolders: "chronicle_v1_study_folders",
  studyCards: "chronicle_v1_study_cards",
  studyInbox: "chronicle_v1_study_inbox",
  studySessions: "chronicle_v1_study_sessions",
  weeklyHealth: "chronicle_v1_weekly_health",
  monthlySavings: "chronicle_v1_monthly_savings",
} as const;

const LOCAL_EVENT = "chronicle-local-update";

export function readLocal<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeLocal<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new CustomEvent(LOCAL_EVENT, { detail: { key } }));
  } catch {
    // Ignore storage quota errors in preview mode
  }
}

export function subscribeLocal(key: string, onChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = (e: Event) => {
    const detail = (e as CustomEvent<{ key?: string }>).detail;
    if (!detail?.key || detail.key === key) {
      onChange();
    }
  };
  const storageHandler = (e: StorageEvent) => {
    if (!e.key || e.key === key) onChange();
  };
  window.addEventListener(LOCAL_EVENT, handler);
  window.addEventListener("storage", storageHandler);
  return () => {
    window.removeEventListener(LOCAL_EVENT, handler);
    window.removeEventListener("storage", storageHandler);
  };
}

/** Seed data used ONLY in Local Preview mode (when Firebase env vars are not set). */
export const DEMO_SETTINGS: UserSettings = {
  ...DEFAULT_USER_SETTINGS,
  fixedExpenses: [
    { id: "fe-1", name: "Tiền nhà", amount: 5_500_000 },
    { id: "fe-2", name: "Điện nước & Internet", amount: 1_200_000 },
    { id: "fe-3", name: "Gửi gia đình", amount: 3_000_000 },
  ],
};

export function createDemoGoals(year: number): YearlyGoal[] {
  return [
    { id: `g-${year}-1`, year, month: 1, title: "Chốt OKR năm & thiết lập thói quen", category: "other", status: "done", order: 0 },
    { id: `g-${year}-2`, year, month: 1, title: "Đọc xong Deep Work", category: "study", status: "done", order: 1 },
    { id: `g-${year}-3`, year, month: 2, title: "IELTS Reading Mock 7.5", category: "study", status: "done", order: 0 },
    { id: `g-${year}-4`, year, month: 2, title: "Duy trì Gym 3 buổi/tuần trọn tháng", category: "health", status: "done", order: 1 },
    { id: `g-${year}-5`, year, month: 3, title: "Hoàn thành System Design: Caching", category: "study", status: "in_progress", order: 0 },
    { id: `g-${year}-6`, year, month: 3, title: "Đạt hạng Vàng tiết kiệm", category: "saving", status: "done", order: 1 },
    { id: `g-${year}-7`, year, month: 4, title: "Khóa UI Systems & Refactoring UI", category: "study", status: "todo", rolledFromMonth: 3, order: 0 },
    { id: `g-${year}-8`, year, month: 5, title: "Cân nặng về mốc 65.0 kg", category: "health", status: "in_progress", order: 0 },
    { id: `g-${year}-9`, year, month: 6, title: "Thi chứng chỉ Cloud Architect", category: "study", status: "todo", order: 0 },
    { id: `g-${year}-10`, year, month: 9, title: "Hoàn thành Side App Android + Widgets", category: "study", status: "todo", order: 0 },
    { id: `g-${year}-11`, year, month: 11, title: "Giải chạy Half Marathon 21km", category: "health", status: "todo", order: 0 },
    { id: `g-${year}-12`, year, month: 12, title: "Tổng kết năm & chốt quỹ dự phòng", category: "saving", status: "todo", order: 0 },
  ];
}

export function createDemoSavings(year: number): MonthlySavingLog[] {
  return [
    {
      monthKey: `${year}-01`, year, month: 1, income: 28_000_000,
      fixedExpensesSnapshot: DEMO_SETTINGS.fixedExpenses, fixedExpensesTotal: 9_700_000,
      otherExpenses: 2_300_000, savedAmount: 16_000_000,
      standardThresholdSnapshot: 10_000_000, rankSnapshot: "silver",
    },
    {
      monthKey: `${year}-02`, year, month: 2, income: 25_000_000,
      fixedExpensesSnapshot: DEMO_SETTINGS.fixedExpenses, fixedExpensesTotal: 9_700_000,
      otherExpenses: 3_300_000, savedAmount: 12_000_000,
      standardThresholdSnapshot: 10_000_000, rankSnapshot: "bronze",
    },
    {
      monthKey: `${year}-03`, year, month: 3, income: 36_000_000,
      fixedExpensesSnapshot: DEMO_SETTINGS.fixedExpenses, fixedExpensesTotal: 9_700_000,
      otherExpenses: 4_300_000, savedAmount: 22_000_000,
      standardThresholdSnapshot: 10_000_000, rankSnapshot: "gold",
    },
    {
      monthKey: `${year}-05`, year, month: 5, income: 44_000_000,
      fixedExpensesSnapshot: DEMO_SETTINGS.fixedExpenses, fixedExpensesTotal: 9_700_000,
      otherExpenses: 3_300_000, savedAmount: 31_000_000,
      standardThresholdSnapshot: 10_000_000, rankSnapshot: "diamond",
    },
  ];
}

export const DEMO_FOLDERS: StudyFolder[] = [
  { id: "f-lang", name: "Ngoại ngữ", color: "blue", order: 0 },
  { id: "f-design", name: "Thiết kế", color: "lavender", order: 1 },
  { id: "f-books", name: "Sách", color: "green", order: 2 },
  { id: "f-cert", name: "Chứng chỉ", color: "amber", order: 3 },
];

export function createDemoStudyCards(year: number): StudyCard[] {
  const pastDue = new Date(Date.now() - 3 * 86_400_000).toISOString();
  const masteredOld = new Date(Date.now() - 33 * 86_400_000).toISOString();
  return [
    {
      id: "sc-1", folderId: "f-design", title: "Đọc xong Refactoring UI",
      column: "planned", estimatedMinutes: 180,
      checklist: [
        { id: "ck-1", text: "Hierarchy & Spacing", done: true },
        { id: "ck-2", text: "Color & Typography", done: false },
      ],
      links: [{ title: "Refactoring UI", url: "https://www.refactoringui.com" }],
      outputType: "summary", outputNote: "", targetWeekKey: `${year}-W24`,
      pinnedGoalId: `g-${year}-7`, pinnedYear: year, pinnedMonth: 4, order: 0,
    },
    {
      id: "sc-2", folderId: "f-cert", title: "System Design: Caching & CDN",
      column: "learning", estimatedMinutes: 240,
      checklist: [
        { id: "ck-3", text: "Write-through vs Write-back", done: true },
        { id: "ck-4", text: "Redis eviction policies", done: true },
        { id: "ck-5", text: "Vẽ kiến trúc demo", done: false },
      ],
      links: [], outputType: "mini_project", outputNote: "",
      targetWeekKey: `${year}-W23`, pinnedGoalId: `g-${year}-5`, pinnedYear: year, pinnedMonth: 3, order: 0,
    },
    {
      id: "sc-3", folderId: "f-lang", title: "IELTS Speaking Part 2 Fluency",
      column: "learning", estimatedMinutes: 120,
      checklist: [{ id: "ck-6", text: "Luyện 10 cue cards", done: false }],
      links: [], outputType: "demo", outputNote: "", targetWeekKey: `${year}-W23`, order: 1,
    },
    {
      id: "sc-4", folderId: "f-books", title: "Designing Data-Intensive Applications Ch.5",
      column: "reviewing", estimatedMinutes: 150,
      checklist: [{ id: "ck-7", text: "Tóm tắt Replication lag", done: true }],
      links: [], outputType: "summary", outputNote: "Ghi chú 5 mô hình replication",
      targetWeekKey: `${year}-W23`, order: 0,
    },
    {
      id: "sc-5", folderId: "f-books", title: "Deep Work — Cal Newport",
      column: "mastered", estimatedMinutes: 300,
      checklist: [{ id: "ck-8", text: "Áp dụng time-blocking", done: true }],
      links: [], outputType: "summary",
      outputNote: "Đã viết note 5 nguyên tắc Deep Work & áp dụng block 90p mỗi sáng.",
      masteredAt: masteredOld, nextReviewAt: pastDue, reviewIntervalDays: 30,
      pinnedGoalId: `g-${year}-2`, pinnedYear: year, pinnedMonth: 1, order: 0,
    },
  ];
}

export const DEMO_INBOX: StudyInboxItem[] = [
  {
    id: "in-1",
    content: "Bài viết về Jetpack Glance SizeMode.Responsive trên Android Developers",
    source: "android",
    status: "pending",
    createdAt: new Date(Date.now() - 2 * 3_600_000).toISOString(),
  },
  {
    id: "in-2",
    content: "Sách: Atomic Habits — tóm tắt khung 4 bước xây dựng thói quen",
    source: "android",
    status: "pending",
    createdAt: new Date(Date.now() - 18 * 3_600_000).toISOString(),
  },
];

export function createDemoSessions(weekKey: string, dates: string[]): StudySession[] {
  return [
    {
      id: "ss-1",
      cardId: "sc-2",
      cardTitleSnapshot: "System Design: Caching & CDN",
      folderColorSnapshot: "amber",
      weekKey,
      date: dates[1] ?? dates[0],
      isCompleted: true,
    },
    {
      id: "ss-2",
      cardId: "sc-3",
      cardTitleSnapshot: "IELTS Speaking Part 2 Fluency",
      folderColorSnapshot: "blue",
      weekKey,
      date: dates[3] ?? dates[0],
      isCompleted: false,
    },
  ];
}

export function createDemoWeeklyHealth(currentWeekKey: string): WeeklyHealthLog[] {
  const w0 = currentWeekKey;
  const w1 = getPreviousIsoWeekKey(w0);
  const w2 = getPreviousIsoWeekKey(w1);
  const w3 = getPreviousIsoWeekKey(w2);
  const w4 = getPreviousIsoWeekKey(w3);
  const w5 = getPreviousIsoWeekKey(w4);

  const make = (
    weekKey: string,
    gymCount: number,
    eatingOutCount: number,
    weightKg: number,
    isFrozen = false
  ): WeeklyHealthLog => {
    const parsed = parseIsoWeekKey(weekKey) ?? { isoYear: 2026, isoWeek: 1 };
    return {
      weekKey,
      year: parsed.isoYear,
      isoWeek: parsed.isoWeek,
      gymCount,
      eatingOutCount,
      weightKg,
      isFrozen,
      hasCheckedIn: true,
    };
  };

  return [
    make(w5, 3, 1, 68.0),
    make(w4, 4, 0, 67.6),
    make(w3, 0, 0, 67.5, true), // frozen travel/sick week
    make(w2, 3, 1, 67.1),
    make(w1, 3, 0, 66.8),
    make(w0, 2, 0, 66.4),
  ];
}
