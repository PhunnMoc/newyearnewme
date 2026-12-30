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
  label: string;
  shortLabel: string;
  description: string;
}

export const KANBAN_COLUMNS: KanbanColumnMeta[] = [
  {
    id: "planned",
    label: "Dự kiến",
    shortLabel: "Dự kiến",
    description: "Kho mục tiêu đã phân loại",
  },
  {
    id: "learning",
    label: "Đang học",
    shortLabel: "Đang học",
    description: "Tập trung theo giới hạn WIP",
  },
  {
    id: "reviewing",
    label: "Ôn tập",
    shortLabel: "Ôn tập",
    description: "Hệ thống hoá & hoàn thiện đầu ra",
  },
  {
    id: "mastered",
    label: "Đã nắm vững",
    shortLabel: "Nắm vững",
    description: "Có đầu ra & vào lịch ôn 30/60 ngày",
  },
];

export const OUTPUT_TYPE_META: Record<
  StudyOutputType,
  { label: string; shortLabel: string; placeholder: string }
> = {
  summary: {
    label: "Bài tóm tắt ngắn",
    shortLabel: "Tóm tắt",
    placeholder: "VD: Đã tóm tắt 5 ý cốt lõi hoặc link Notion/Markdown...",
  },
  mini_project: {
    label: "Mini-project",
    shortLabel: "Mini-project",
    placeholder: "VD: Link GitHub repo hoặc mô tả tính năng đã build...",
  },
  demo: {
    label: "Buổi demo",
    shortLabel: "Buổi demo",
    placeholder: "VD: Link slide, video record hoặc ghi chú buổi chia sẻ...",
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
  label: string;
  dotHex: string;
  badgeStyle: {
    backgroundColor: string;
    color: string;
  };
}

export const PASTEL_STYLES: Record<PastelColor, PastelStyle> = {
  blue: {
    label: "Xanh dương",
    dotHex: "#93C5FD",
    badgeStyle: {
      backgroundColor: "var(--pastel-blue-bg)",
      color: "var(--pastel-blue-fg)",
    },
  },
  green: {
    label: "Xanh lá",
    dotHex: "#86EFAC",
    badgeStyle: {
      backgroundColor: "var(--pastel-green-bg)",
      color: "var(--pastel-green-fg)",
    },
  },
  amber: {
    label: "Vàng ấm",
    dotHex: "#FDE68A",
    badgeStyle: {
      backgroundColor: "var(--pastel-amber-bg)",
      color: "var(--pastel-amber-fg)",
    },
  },
  coral: {
    label: "San hô",
    dotHex: "#FCA5A5",
    badgeStyle: {
      backgroundColor: "var(--pastel-coral-bg)",
      color: "var(--pastel-coral-fg)",
    },
  },
  lavender: {
    label: "Tím oải hương",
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
