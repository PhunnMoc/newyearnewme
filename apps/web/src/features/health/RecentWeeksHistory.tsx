"use client";

import { useMemo } from "react";
import {
  AlertTriangle,
  Check,
  History,
  Snowflake,
} from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import {
  EATING_OUT_WEEKLY_LIMIT,
  GYM_WEEKLY_TARGET,
  getPreviousIsoWeekKey,
  parseIsoWeekKey,
} from "@/lib/domain";
import type { WeeklyHealthLog } from "@/types/domain";
import { formatWeekDateRange } from "./useHealthData";

interface RecentWeeksHistoryProps {
  currentWeekKey: string;
  selectedWeekKey: string;
  logsByWeek: Map<string, WeeklyHealthLog>;
  onSelectWeek: (weekKey: string) => void;
}

const RECENT_WEEK_COUNT = 6;

export function RecentWeeksHistory({
  currentWeekKey,
  selectedWeekKey,
  logsByWeek,
  onSelectWeek,
}: RecentWeeksHistoryProps) {
  const { t } = useLocale();
  const recentWeekKeys = useMemo(() => {
    const keys: string[] = [];
    let cursor = currentWeekKey;
    for (let i = 0; i < RECENT_WEEK_COUNT; i += 1) {
      keys.push(cursor);
      cursor = getPreviousIsoWeekKey(cursor);
    }
    return keys;
  }, [currentWeekKey]);

  const isSelectedOutsideWindow = !recentWeekKeys.includes(selectedWeekKey);

  return (
    <section
      aria-label={t("health.historyAria")}
      className="rounded-md border border-outline-variant bg-surface-container p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-on-surface-variant" />
          <h2 className="text-sm font-semibold text-on-surface">
            {t("health.historyTitle")}
          </h2>
          <span className="text-xs text-on-surface-variant">
            {t("health.historyHint")}
          </span>
        </div>

        {isSelectedOutsideWindow && (
          <span className="tabular-metric rounded-full border border-outline-variant bg-surface-low px-2.5 py-0.5 text-[11px] font-medium text-on-surface-variant">
            {t("health.historyOlderBadge", { weekKey: selectedWeekKey })}
          </span>
        )}
      </div>

      <div className="mt-4 overflow-x-auto rounded border border-outline-variant">
        <table className="w-full min-w-[600px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-outline-variant bg-surface-low text-[11px] uppercase tracking-wider text-on-surface-variant">
              <th className="px-3.5 py-2.5 font-semibold">
                {t("health.colIsoWeek")}
              </th>
              <th className="px-3.5 py-2.5 font-semibold">
                {t("health.colGym")}
              </th>
              <th className="px-3.5 py-2.5 font-semibold">
                {t("health.colEatingOut")}
              </th>
              <th className="px-3.5 py-2.5 font-semibold">
                {t("health.colStatus")}
              </th>
              <th className="px-3.5 py-2.5 text-right font-semibold">
                {t("health.colWeight")}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant">
            {recentWeekKeys.map((weekKey) => {
              const log = logsByWeek.get(weekKey);
              const parsed = parseIsoWeekKey(weekKey);
              const isSelected = weekKey === selectedWeekKey;
              const isCurrent = weekKey === currentWeekKey;

              const gymCount = log?.gymCount ?? 0;
              const eatingOutCount = log?.eatingOutCount ?? 0;
              const isFrozen = log?.isFrozen ?? false;
              const hasCheckedIn = log?.hasCheckedIn ?? false;

              const gymOk = gymCount >= GYM_WEEKLY_TARGET;
              const eatingBusted =
                !isFrozen && eatingOutCount > EATING_OUT_WEEKLY_LIMIT;

              return (
                <tr
                  key={weekKey}
                  onClick={() => onSelectWeek(weekKey)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelectWeek(weekKey);
                    }
                  }}
                  tabIndex={0}
                  aria-selected={isSelected}
                  className={`transition-colors duration-150 cursor-pointer focus:outline-none ${
                    isSelected
                      ? "bg-surface-high"
                      : "bg-surface-container hover:bg-surface-low"
                  }`}
                >
                  {/* Week column */}
                  <td className="px-3.5 py-2.5">
                    <div className="flex items-center gap-2">
                      <span
                        className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                          isSelected ? "bg-primary" : "bg-transparent"
                        }`}
                      />
                      <span className="tabular-metric font-semibold text-on-surface">
                        {t("common.weekWithNumber", {
                          week: parsed ? parsed.isoWeek : weekKey,
                        })}
                      </span>
                      <span className="tabular-metric text-on-surface-variant">
                        ({formatWeekDateRange(weekKey)})
                      </span>
                      {isCurrent && (
                        <span className="rounded border border-outline-variant bg-surface-low px-1.5 py-0.5 text-[10px] font-semibold text-on-surface-variant">
                          {t("common.current")}
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Gym column */}
                  <td className="px-3.5 py-2.5">
                    {log ? (
                      <span
                        className={`tabular-metric inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-medium ${
                          isFrozen
                            ? "border-outline-variant bg-surface-low text-on-surface-variant"
                            : gymOk
                              ? "border-cat-health/40 bg-[var(--pastel-green-bg)] text-[var(--pastel-green-fg)]"
                              : "border-outline-variant bg-surface-low text-on-surface"
                        }`}
                      >
                        {gymOk && !isFrozen && <Check className="h-3 w-3" />}
                        {gymCount}/{GYM_WEEKLY_TARGET}
                      </span>
                    ) : (
                      <span className="tabular-metric text-on-surface-variant">
                        0/{GYM_WEEKLY_TARGET}
                      </span>
                    )}
                  </td>

                  {/* Eating out column */}
                  <td className="px-3.5 py-2.5">
                    {log ? (
                      <span
                        className={`tabular-metric inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-medium ${
                          isFrozen
                            ? "border-outline-variant bg-surface-low text-on-surface-variant"
                            : eatingBusted
                              ? "border-[var(--pastel-coral-fg)]/45 bg-[var(--pastel-coral-bg)] text-[var(--pastel-coral-fg)]"
                              : hasCheckedIn
                                ? "border-cat-health/40 bg-[var(--pastel-green-bg)] text-[var(--pastel-green-fg)]"
                                : "border-outline-variant bg-surface-low text-on-surface-variant"
                        }`}
                      >
                        {eatingBusted && <AlertTriangle className="h-3 w-3" />}
                        {eatingOutCount}/{EATING_OUT_WEEKLY_LIMIT}
                      </span>
                    ) : (
                      <span className="tabular-metric text-on-surface-variant">
                        —
                      </span>
                    )}
                  </td>

                  {/* Status / Frozen column */}
                  <td className="px-3.5 py-2.5">
                    {isFrozen ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[var(--pastel-blue-fg)]/30 bg-[var(--pastel-blue-bg)] px-2 py-0.5 font-medium text-[var(--pastel-blue-fg)]">
                        <Snowflake className="h-3 w-3" />
                        {t("health.statusFrozen")}
                      </span>
                    ) : hasCheckedIn ? (
                      <span className="text-on-surface-variant">
                        {t("health.confirmed")}
                      </span>
                    ) : (
                      <span className="text-on-surface-variant/70">
                        {t("health.notConfirmed")}
                      </span>
                    )}
                  </td>

                  {/* Weight column */}
                  <td className="tabular-metric px-3.5 py-2.5 text-right font-medium text-on-surface">
                    {log?.weightKg !== undefined
                      ? `${log.weightKg.toFixed(1)} kg`
                      : "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
