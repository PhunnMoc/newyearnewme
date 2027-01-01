import type { TranslationKey } from "@/i18n";
import {
  formatIsoWeekKey,
  getWeeksInIsoYear,
  parseIsoWeekKey,
} from "@/lib/domain";
import type {
  KanbanColumn,
  PastelColor,
  StudyOutputType,
} from "@/types/domain";

export interface KanbanColumnMeta {
  id: KanbanColumn;
  labelKey: TranslationKey;
  shortLabelKey: TranslationKey;
  descriptionKey: TranslationKey;
}

export const KANBAN_COLUMNS: KanbanColumnMeta[] = [
  {
    id: "planned",
    labelKey: "study.col.planned",
    shortLabelKey: "study.col.planned",
    descriptionKey: "study.col.plannedDesc",
  },
  {
    id: "learning",
    labelKey: "study.col.learning",
    shortLabelKey: "study.col.learning",
    descriptionKey: "study.col.learningDesc",
  },
  {
    id: "reviewing",
    labelKey: "study.col.reviewing",
    shortLabelKey: "study.col.reviewing",
    descriptionKey: "study.col.reviewingDesc",
  },
  {
    id: "mastered",
    labelKey: "study.col.mastered",
    shortLabelKey: "study.col.masteredShort",
    descriptionKey: "study.col.masteredDesc",
  },
];

export const OUTPUT_TYPE_META: Record<
  StudyOutputType,
  {
    labelKey: TranslationKey;
    shortLabelKey: TranslationKey;
    placeholderKey: TranslationKey;
  }
> = {
  summary: {
    labelKey: "study.output.summary",
    shortLabelKey: "study.output.summaryShort",
    placeholderKey: "study.output.summaryPlaceholder",
  },
  mini_project: {
    labelKey: "study.output.mini_project",
    shortLabelKey: "study.output.mini_projectShort",
    placeholderKey: "study.output.mini_projectPlaceholder",
  },
  demo: {
    labelKey: "study.output.demo",
    shortLabelKey: "study.output.demoShort",
    placeholderKey: "study.output.demoPlaceholder",
  },
};

export const OUTPUT_TYPES: StudyOutputType[] = [
  "summary",
  "mini_project",
  "demo",
];

export const PASTEL_COLORS: PastelColor[] = [
  "blue",
  "green",
  "amber",
  "coral",
  "lavender",
];

export interface PastelStyle {
  labelKey: TranslationKey;
  dotHex: string;
  badgeStyle: {
    backgroundColor: string;
    color: string;
  };
}

export const PASTEL_STYLES: Record<PastelColor, PastelStyle> = {
  blue: {
    labelKey: "study.color.blue",
    dotHex: "#93C5FD",
    badgeStyle: {
      backgroundColor: "var(--pastel-blue-bg)",
      color: "var(--pastel-blue-fg)",
    },
  },
  green: {
    labelKey: "study.color.green",
    dotHex: "#86EFAC",
    badgeStyle: {
      backgroundColor: "var(--pastel-green-bg)",
      color: "var(--pastel-green-fg)",
    },
  },
  amber: {
    labelKey: "study.color.amber",
    dotHex: "#FDE68A",
    badgeStyle: {
      backgroundColor: "var(--pastel-amber-bg)",
      color: "var(--pastel-amber-fg)",
    },
  },
  coral: {
    labelKey: "study.color.coral",
    dotHex: "#FCA5A5",
    badgeStyle: {
      backgroundColor: "var(--pastel-coral-bg)",
      color: "var(--pastel-coral-fg)",
    },
  },
  lavender: {
    labelKey: "study.color.lavender",
    dotHex: "#D8B4FE",
    badgeStyle: {
      backgroundColor: "var(--pastel-purple-bg)",
      color: "var(--pastel-purple-fg)",
    },
  },
};

export const WEEKDAY_LABELS = [
  "Thứ 2",
  "Thứ 3",
  "Thứ 4",
  "Thứ 5",
  "Thứ 6",
  "Thứ 7",
  "Chủ nhật",
] as const;

export const WEEKDAY_SHORT_LABELS = [
  "T2",
  "T3",
  "T4",
  "T5",
  "T6",
  "T7",
  "CN",
] as const;

export const ISO_WEEK_REGEX = /^\d{4}-W(0[1-9]|[1-4]\d|5[0-3])$/;

export function getNextIsoWeekKey(weekKey: string): string {
  const parsed = parseIsoWeekKey(weekKey);
  if (!parsed) {
    throw new Error(`Invalid ISO week key: ${weekKey}`);
  }
  const maxWeeks = getWeeksInIsoYear(parsed.isoYear);
  if (parsed.isoWeek < maxWeeks) {
    return formatIsoWeekKey(parsed.isoYear, parsed.isoWeek + 1);
  }
  return formatIsoWeekKey(parsed.isoYear + 1, 1);
}

export function formatYmdToDdMm(ymd: string): string {
  const parts = ymd.split("-");
  if (parts.length !== 3) return ymd;
  return `${parts[2]}/${parts[1]}`;
}

export function formatDateToYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatDateDdMmYyyy(date: Date): string {
  const d = String(date.getDate()).padStart(2, "0");
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const y = date.getFullYear();
  return `${d}/${m}/${y}`;
}

export function formatHoursFromMinutes(minutes: number): string {
  const hours = minutes / 60;
  if (Number.isInteger(hours)) return String(hours);
  return hours.toFixed(1);
}

export function addDaysYmd(ymd: string, days: number): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  const ny = dt.getUTCFullYear();
  const nm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const nd = String(dt.getUTCDate()).padStart(2, "0");
  return `${ny}-${nm}-${nd}`;
}
