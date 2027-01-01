import type { TranslationKey } from "@/i18n";
import type { SavingRank, SavingRankThresholds } from "@/types/domain";

export const NEGATIVE_BAR_HEX = "#FCA5A5";
export const EMPTY_BAR_HEX = "#2A2A2A";

export interface SavingRankMeta {
  rank: SavingRank;
  labelKey: TranslationKey;
  shortLabelKey: TranslationKey;
  subtitleKey: TranslationKey;
  hex: string;
  dotClass: string;
  badgeClass: string;
}

export const SAVING_RANK_META: Record<SavingRank, SavingRankMeta> = {
  none: {
    rank: "none",
    labelKey: "saving.rank.none",
    shortLabelKey: "saving.rank.noneShort",
    subtitleKey: "saving.rank.noneSub",
    hex: "#919191",
    dotClass: "bg-rank-unranked",
    badgeClass:
      "border-outline-variant bg-surface-low text-on-surface-variant",
  },
  bronze: {
    rank: "bronze",
    labelKey: "saving.rank.bronze",
    shortLabelKey: "saving.rank.bronzeShort",
    subtitleKey: "saving.rank.bronzeSub",
    hex: "#FDBA74",
    dotClass: "bg-rank-bronze",
    badgeClass:
      "border-rank-bronze/50 bg-[var(--pastel-amber-bg)] text-[var(--pastel-amber-fg)]",
  },
  silver: {
    rank: "silver",
    labelKey: "saving.rank.silver",
    shortLabelKey: "saving.rank.silverShort",
    subtitleKey: "saving.rank.silverSub",
    hex: "#CBD5E1",
    dotClass: "bg-rank-silver",
    badgeClass:
      "border-rank-silver/60 bg-surface-highest text-on-surface",
  },
  gold: {
    rank: "gold",
    labelKey: "saving.rank.gold",
    shortLabelKey: "saving.rank.goldShort",
    subtitleKey: "saving.rank.goldSub",
    hex: "#FDE68A",
    dotClass: "bg-rank-gold",
    badgeClass:
      "border-rank-gold/60 bg-[var(--pastel-amber-bg)] text-[var(--pastel-amber-fg)]",
  },
  diamond: {
    rank: "diamond",
    labelKey: "saving.rank.diamond",
    shortLabelKey: "saving.rank.diamondShort",
    subtitleKey: "saving.rank.diamondSub",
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
): { rank: SavingRank; labelKey: TranslationKey; threshold: number } | null {
  if (rank === "none") {
    return {
      rank: "bronze",
      labelKey: SAVING_RANK_META.bronze.labelKey,
      threshold: thresholds.bronze,
    };
  }
  if (rank === "bronze") {
    return {
      rank: "silver",
      labelKey: SAVING_RANK_META.silver.labelKey,
      threshold: thresholds.silver,
    };
  }
  if (rank === "silver") {
    return {
      rank: "gold",
      labelKey: SAVING_RANK_META.gold.labelKey,
      threshold: thresholds.gold,
    };
  }
  if (rank === "gold") {
    return {
      rank: "diamond",
      labelKey: SAVING_RANK_META.diamond.labelKey,
      threshold: thresholds.diamond,
    };
  }
  return null;
}
