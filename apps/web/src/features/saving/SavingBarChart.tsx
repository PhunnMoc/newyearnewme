"use client";

import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useLocale } from "@/contexts/LocaleContext";
import { formatMonthName, formatMonthShort } from "@/i18n";
import { formatCompactVnd, formatVnd } from "@/features/settings/useUserSettings";
import type {
  MonthlySavingLog,
  SavingRank,
  SavingRankThresholds,
} from "@/types/domain";
import {
  EMPTY_BAR_HEX,
  NEGATIVE_BAR_HEX,
  SAVING_RANK_META,
} from "./rankMeta";

interface ChartMonthDatum {
  month: number;
  label: string;
  savedAmount: number;
  hasLog: boolean;
  rank: SavingRank;
  log?: MonthlySavingLog;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: ChartMonthDatum }>;
  year: number;
}

function SavingChartTooltip({ active, payload, year }: CustomTooltipProps) {
  const { locale, t } = useLocale();
  if (!active || !payload || payload.length === 0) return null;
  const datum = payload[0]?.payload;
  if (!datum) return null;

  const log = datum.log;
  const meta = SAVING_RANK_META[datum.rank];
  const isNegative = log ? log.savedAmount < 0 : false;
  const monthName = formatMonthName(locale, datum.month);

  return (
    <div className="min-w-[210px] rounded-md border border-outline-variant bg-surface-high p-3 text-xs text-on-surface">
      <div className="flex items-center justify-between gap-3 border-b border-outline-variant/70 pb-2">
        <span className="font-semibold text-on-surface">
          {monthName}/{year}
        </span>
        {log ? (
          <span
            className={`inline-flex items-center gap-1.5 rounded border px-1.5 py-0.5 text-[11px] font-medium ${meta.badgeClass}`}
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{
                backgroundColor: isNegative ? NEGATIVE_BAR_HEX : meta.hex,
              }}
            />
            {t(meta.shortLabelKey)}
          </span>
        ) : (
          <span className="text-[11px] text-outline">
            {t("saving.notCheckedIn")}
          </span>
        )}
      </div>

      {log ? (
        <div className="mt-2 space-y-1">
          <div className="flex items-center justify-between gap-4">
            <span className="text-on-surface-variant">
              {t("checkIn.tooltipSaving")}
            </span>
            <span
              className={`tabular-metric font-semibold ${
                isNegative
                  ? "text-[var(--pastel-coral-fg)]"
                  : "text-on-surface"
              }`}
            >
              {formatVnd(log.savedAmount)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-outline">{t("checkIn.tooltipIncome")}</span>
            <span className="tabular-metric text-on-surface-variant">
              {formatVnd(log.income)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-outline">{t("checkIn.tooltipFixed")}</span>
            <span className="tabular-metric text-on-surface-variant">
              -{formatVnd(log.fixedExpensesTotal)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-outline">{t("checkIn.tooltipOther")}</span>
            <span className="tabular-metric text-on-surface-variant">
              -{formatVnd(log.otherExpenses)}
            </span>
          </div>
        </div>
      ) : (
        <p className="mt-2 text-on-surface-variant">
          {t("checkIn.tooltipEmpty")}
        </p>
      )}

      <p className="mt-2 border-t border-outline-variant/60 pt-1.5 text-[11px] text-outline">
        {t("checkIn.tooltipHint", { month: monthName })}
      </p>
    </div>
  );
}

interface SavingBarChartProps {
  year: number;
  savingsByMonth: Record<number, MonthlySavingLog>;
  savingRanks: SavingRankThresholds;
  selectedMonth: number;
  onSelectMonth: (month: number) => void;
}

export function SavingBarChart({
  year,
  savingsByMonth,
  savingRanks,
  selectedMonth,
  onSelectMonth,
}: SavingBarChartProps) {
  const { locale, t } = useLocale();
  const data = useMemo<ChartMonthDatum[]>(() => {
    return Array.from({ length: 12 }, (_, idx) => {
      const month = idx + 1;
      const log = savingsByMonth[month];
      return {
        month,
        label: formatMonthShort(locale, month),
        savedAmount: log ? log.savedAmount : 0,
        hasLog: Boolean(log),
        rank: log ? log.rankSnapshot : "none",
        log,
      };
    });
  }, [savingsByMonth, locale]);

  const yDomain = useMemo<[number, number]>(() => {
    let minVal = 0;
    let maxVal = Math.max(savingRanks.bronze * 1.15, 1_000_000);
    for (const item of data) {
      if (item.hasLog) {
        if (item.savedAmount < minVal) minVal = item.savedAmount;
        if (item.savedAmount > maxVal) maxVal = item.savedAmount;
      }
    }
    const paddedMax = Math.ceil((maxVal * 1.12) / 1_000_000) * 1_000_000;
    const paddedMin =
      minVal < 0 ? Math.floor((minVal * 1.18) / 1_000_000) * 1_000_000 : 0;
    return [paddedMin, Math.max(paddedMax, 2_000_000)];
  }, [data, savingRanks.bronze]);

  const handleChartClick = (state: { activeLabel?: string | number }) => {
    if (typeof state?.activeLabel === "string") {
      const match = data.find((d) => d.label === state.activeLabel);
      if (match) {
        onSelectMonth(match.month);
      }
    }
  };

  return (
    <section className="rounded-md border border-outline-variant bg-surface-container p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-outline-variant/70 pb-4">
        <div>
          <h2 className="font-editorial text-xl font-semibold text-on-surface">
            {t("checkIn.barChartTitle", { year })}
          </h2>
          <p className="mt-0.5 text-xs text-on-surface-variant">
            {t("checkIn.barChartSubtitle")}
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded border border-outline-variant bg-surface-low px-2.5 py-1 text-xs text-on-surface-variant">
          <span className="h-0 w-4 border-t border-dashed border-rank-bronze" />
          <span>{t("checkIn.currentStandard")}</span>
          <span className="tabular-metric font-semibold text-on-surface">
            {formatCompactVnd(savingRanks.bronze)}
          </span>
        </div>
      </div>

      <div className="mt-4 h-[290px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 14, right: 12, left: 4, bottom: 4 }}
            onClick={handleChartClick}
            className="cursor-pointer"
          >
            <CartesianGrid
              stroke="var(--outline-variant)"
              strokeOpacity={0.35}
              strokeDasharray="3 3"
              vertical={false}
            />
            <XAxis
              dataKey="label"
              axisLine={{ stroke: "var(--outline-variant)" }}
              tickLine={false}
              tick={{ fill: "var(--on-surface-variant)", fontSize: 12 }}
            />
            <YAxis
              domain={yDomain}
              axisLine={false}
              tickLine={false}
              width={56}
              tickFormatter={(val: number) => formatCompactVnd(val)}
              tick={{
                fill: "var(--outline)",
                fontSize: 11,
                fontFamily: "var(--font-mono)",
              }}
            />
            <Tooltip
              cursor={{ fill: "var(--surface-container-high)", fillOpacity: 0.45 }}
              content={<SavingChartTooltip year={year} />}
            />
            <ReferenceLine
              y={0}
              stroke="var(--outline)"
              strokeWidth={1}
            />
            {savingRanks.bronze > 0 && (
              <ReferenceLine
                y={savingRanks.bronze}
                stroke={SAVING_RANK_META.bronze.hex}
                strokeDasharray="5 4"
                strokeWidth={1.5}
              />
            )}
            <Bar
              dataKey="savedAmount"
              maxBarSize={40}
              radius={[4, 4, 0, 0]}
              isAnimationActive={false}
              onClick={(barData) => {
                const month = (barData as { payload?: ChartMonthDatum })?.payload
                  ?.month;
                if (typeof month === "number" && month >= 1 && month <= 12) {
                  onSelectMonth(month);
                }
              }}
            >
              {data.map((entry) => {
                const isSelected = entry.month === selectedMonth;
                let fill = EMPTY_BAR_HEX;
                if (entry.hasLog) {
                  fill =
                    entry.savedAmount < 0
                      ? NEGATIVE_BAR_HEX
                      : SAVING_RANK_META[entry.rank].hex;
                }
                return (
                  <Cell
                    key={`cell-${entry.month}`}
                    fill={fill}
                    fillOpacity={entry.hasLog ? (isSelected ? 1 : 0.85) : 0}
                    stroke={
                      isSelected && entry.hasLog
                        ? "var(--on-surface)"
                        : "transparent"
                    }
                    strokeWidth={isSelected && entry.hasLog ? 1.5 : 0}
                    className="cursor-pointer"
                  />
                );
              })}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* 5-Tier Rank Legend + Negative indicator */}
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-outline-variant/70 pt-3.5 text-xs">
        <div className="inline-flex items-center gap-1.5 text-on-surface-variant">
          <span
            className="h-2.5 w-2.5 rounded-sm"
            style={{ backgroundColor: SAVING_RANK_META.none.hex }}
          />
          <span>{t("saving.rank.noneShort")}</span>
          <span className="tabular-metric text-outline">
            &lt; {formatCompactVnd(savingRanks.bronze)}
          </span>
        </div>

        <div className="inline-flex items-center gap-1.5 text-on-surface-variant">
          <span
            className="h-2.5 w-2.5 rounded-sm"
            style={{ backgroundColor: SAVING_RANK_META.bronze.hex }}
          />
          <span>{t("saving.rank.bronzeShort")}</span>
          <span className="tabular-metric text-outline">
            ≥ {formatCompactVnd(savingRanks.bronze)}
          </span>
        </div>

        <div className="inline-flex items-center gap-1.5 text-on-surface-variant">
          <span
            className="h-2.5 w-2.5 rounded-sm"
            style={{ backgroundColor: SAVING_RANK_META.silver.hex }}
          />
          <span>{t("saving.rank.silverShort")}</span>
          <span className="tabular-metric text-outline">
            ≥ {formatCompactVnd(savingRanks.silver)}
          </span>
        </div>

        <div className="inline-flex items-center gap-1.5 text-on-surface-variant">
          <span
            className="h-2.5 w-2.5 rounded-sm"
            style={{ backgroundColor: SAVING_RANK_META.gold.hex }}
          />
          <span>{t("saving.rank.goldShort")}</span>
          <span className="tabular-metric text-outline">
            ≥ {formatCompactVnd(savingRanks.gold)}
          </span>
        </div>

        <div className="inline-flex items-center gap-1.5 text-on-surface-variant">
          <span
            className="h-2.5 w-2.5 rounded-sm"
            style={{ backgroundColor: SAVING_RANK_META.diamond.hex }}
          />
          <span>{t("saving.rank.diamondShort")}</span>
          <span className="tabular-metric text-outline">
            ≥ {formatCompactVnd(savingRanks.diamond)}
          </span>
        </div>

        <div className="inline-flex items-center gap-1.5 text-on-surface-variant">
          <span
            className="h-2.5 w-2.5 rounded-sm"
            style={{ backgroundColor: NEGATIVE_BAR_HEX }}
          />
          <span>{t("checkIn.negativeSaving")}</span>
          <span className="tabular-metric text-outline">&lt; 0</span>
        </div>
      </div>
    </section>
  );
}
