import type { SavingRank, SavingRankThresholds } from "@/types/domain";

export const NEGATIVE_BAR_HEX = "#FCA5A5";
export const EMPTY_BAR_HEX = "#2A2A2A";

export interface SavingRankMeta {
  rank: SavingRank;
  label: string;
  shortLabel: string;
  subtitle: string;
  hex: string;
  dotClass: string;
  badgeClass: string;
}

export const SAVING_RANK_META: Record<SavingRank, SavingRankMeta> = {
  none: {
    rank: "none",
    label: "Chưa đạt",
    shortLabel: "Chưa đạt",
    subtitle: "Dưới mốc đạt chuẩn",
    hex: "#919191",
    dotClass: "bg-rank-unranked",
    badgeClass:
      "border-outline-variant bg-surface-low text-on-surface-variant",
  },
  bronze: {
    rank: "bronze",
    label: "Hạng Đồng",
    shortLabel: "Đồng",
    subtitle: "Đạt chuẩn",
    hex: "#FDBA74",
    dotClass: "bg-rank-bronze",
    badgeClass:
      "border-rank-bronze/50 bg-[var(--pastel-amber-bg)] text-[var(--pastel-amber-fg)]",
  },
  silver: {
    rank: "silver",
    label: "Hạng Bạc",
    shortLabel: "Bạc",
    subtitle: "Vượt chuẩn",
    hex: "#CBD5E1",
    dotClass: "bg-rank-silver",
    badgeClass:
      "border-rank-silver/60 bg-surface-highest text-on-surface",
  },
  gold: {
    rank: "gold",
    label: "Hạng Vàng",
    shortLabel: "Vàng",
    subtitle: "Xuất sắc",
    hex: "#FDE68A",
    dotClass: "bg-rank-gold",
    badgeClass:
      "border-rank-gold/60 bg-[var(--pastel-amber-bg)] text-[var(--pastel-amber-fg)]",
  },
  diamond: {
    rank: "diamond",
    label: "Kim Cương",
    shortLabel: "Kim Cương",
    subtitle: "Đột phá",
    hex: "#93C5FD",
    dotClass: "bg-rank-diamond",
    badgeClass:
      "border-rank-diamond/60 bg-[var(--pastel-blue-bg)] text-[var(--pastel-blue-fg)]",
  },
};

export const ORDERED_RANKS: SavingRank[] = [
  "none",
  "bronze",
  "silver",
  "gold",
  "diamond",
];

export function formatMonthKey(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, "0")}`;
}

export function getNextRankTarget(
  rank: SavingRank,
  thresholds: SavingRankThresholds
): { rank: SavingRank; label: string; threshold: number } | null {
  if (rank === "none") {
    return {
      rank: "bronze",
      label: SAVING_RANK_META.bronze.label,
      threshold: thresholds.bronze,
    };
  }
  if (rank === "bronze") {
    return {
      rank: "silver",
      label: SAVING_RANK_META.silver.label,
      threshold: thresholds.silver,
    };
  }
  if (rank === "silver") {
    return {
      rank: "gold",
      label: SAVING_RANK_META.gold.label,
      threshold: thresholds.gold,
    };
  }
  if (rank === "gold") {
    return {
      rank: "diamond",
      label: SAVING_RANK_META.diamond.label,
      threshold: thresholds.diamond,
    };
  }
  return null;
}
