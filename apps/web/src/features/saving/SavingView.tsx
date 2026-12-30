"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Flame,
  PiggyBank,
  SlidersHorizontal,
} from "lucide-react";
import { useClientNow, useYear } from "@/contexts/YearContext";
import {
  formatCompactVnd,
  formatVnd,
  useUserSettings,
} from "@/features/settings/useUserSettings";
import { calculateSavingYearSummary } from "@/lib/domain";
import { MonthlyCheckInCard } from "./MonthlyCheckInCard";
import { SavingBarChart } from "./SavingBarChart";
import { useSavingData } from "./useSavingData";

export function SavingView() {
  const { year } = useYear();
  const clientNow = useClientNow();
  const currentMonth = clientNow ? clientNow.getMonth() + 1 : null;
  const currentYear = clientNow ? clientNow.getFullYear() : null;

  const {
    settings,
    loading: settingsLoading,
    error: settingsError,
  } = useUserSettings();

  const {
    savings,
    savingsByMonth,
    loading: savingsLoading,
    saving,
    error: savingsError,
    isPreviewMode,
    saveMonthCheckIn,
    deleteMonthCheckIn,
  } = useSavingData(year);

  const [selectedMonthOverride, setSelectedMonthOverride] = useState<
    number | null
  >(null);

  const selectedMonth = selectedMonthOverride ?? currentMonth ?? 1;

  const summary = useMemo(
    () => calculateSavingYearSummary(savings),
    [savings]
  );

  const isLoading = settingsLoading || savingsLoading;
  const combinedError = savingsError ?? settingsError;

  if (isLoading) {
    return (
      <div className="space-y-6 pb-12">
        <div className="h-10 w-64 rounded bg-surface-container" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="h-28 rounded-md border border-outline-variant bg-surface-container" />
          <div className="h-28 rounded-md border border-outline-variant bg-surface-container" />
          <div className="h-28 rounded-md border border-outline-variant bg-surface-container" />
        </div>
        <div className="h-80 rounded-md border border-outline-variant bg-surface-container" />
        <div className="h-96 rounded-md border border-outline-variant bg-surface-container" />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Page Header */}
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-outline-variant pb-5">
        <div>
          <h1 className="font-editorial text-3xl font-semibold tracking-tight text-on-surface">
            Tiết kiệm &amp; Xếp hạng Rank
          </h1>
          <p className="mt-1 text-sm text-on-surface-variant">
            Theo dõi tổng tiết kiệm năm{" "}
            <span className="tabular-metric font-medium text-on-surface">
              {year}
            </span>
            , biểu đồ 12 tháng theo bậc Rank và Check-in cuối tháng với bản sao
            khoản cố định độc lập.
          </p>
        </div>

        <Link
          href="/settings"
          className="inline-flex items-center gap-2 rounded border border-outline-variant bg-surface-container px-3.5 py-2 text-xs font-medium text-on-surface-variant transition-colors duration-150 hover:bg-surface-high hover:text-on-surface"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          Cài đặt Rank &amp; Cố định
        </Link>
      </header>

      {combinedError && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-md border border-error/40 bg-error-container px-4 py-3 text-sm text-on-error-container"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{combinedError}</span>
        </div>
      )}

      {/* Khu vực 1 — Tổng quan năm (Summary KPI Cards + 12-Month Bar Chart) */}
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {/* KPI 1: Total cumulative savings */}
          <div className="rounded-md border border-outline-variant bg-surface-container p-5">
            <div className="flex items-center justify-between text-on-surface-variant">
              <span className="text-xs font-medium">
                Tổng tiết kiệm lũy kế năm {year}
              </span>
              <PiggyBank className="h-4 w-4 text-cat-saving" />
            </div>
            <p
              className={`tabular-metric mt-3 text-2xl font-semibold ${
                summary.totalSaved < 0
                  ? "text-[var(--pastel-coral-fg)]"
                  : "text-on-surface"
              }`}
            >
              {formatVnd(summary.totalSaved)}
            </p>
            <p className="mt-1.5 text-xs text-outline">
              Đã ghi nhận{" "}
              <span className="tabular-metric text-on-surface-variant">
                {savings.length}/12
              </span>{" "}
              tháng
              {savings.length > 0 && (
                <>
                  {" "}
                  · TB{" "}
                  <span className="tabular-metric text-on-surface-variant">
                    {formatCompactVnd(summary.totalSaved / savings.length)}
                  </span>
                  /tháng
                </>
              )}
            </p>
          </div>

          {/* KPI 2: Standard months count */}
          <div className="rounded-md border border-outline-variant bg-surface-container p-5">
            <div className="flex items-center justify-between text-on-surface-variant">
              <span className="text-xs font-medium">Số tháng đạt chuẩn</span>
              <CheckCircle2 className="h-4 w-4 text-cat-health" />
            </div>
            <p className="tabular-metric mt-3 text-2xl font-semibold text-on-surface">
              {summary.standardMonthsCount}/12 tháng
            </p>
            <p className="mt-1.5 text-xs text-outline">
              Tính theo mốc chuẩn snapshot của từng tháng (hiện tại:{" "}
              <span className="tabular-metric text-on-surface-variant">
                {formatCompactVnd(settings.savingRanks.bronze)}
              </span>
              )
            </p>
          </div>

          {/* KPI 3: Consecutive standard streak */}
          <div className="rounded-md border border-outline-variant bg-surface-container p-5">
            <div className="flex items-center justify-between text-on-surface-variant">
              <span className="text-xs font-medium">
                Chuỗi tháng đạt chuẩn liên tiếp
              </span>
              <Flame className="h-4 w-4 text-rank-bronze" />
            </div>
            <p className="tabular-metric mt-3 text-2xl font-semibold text-on-surface">
              {summary.currentStandardStreak} tháng
            </p>
            <p className="mt-1.5 text-xs text-outline">
              {summary.currentStandardStreak > 0
                ? "Chuỗi liên tục tính đến tháng check-in gần nhất"
                : "Chưa có chuỗi đạt chuẩn liên tiếp trong năm này"}
            </p>
          </div>
        </div>

        {/* 12-Month Recharts Bar Chart */}
        <SavingBarChart
          year={year}
          savingsByMonth={savingsByMonth}
          savingRanks={settings.savingRanks}
          selectedMonth={selectedMonth}
          onSelectMonth={setSelectedMonthOverride}
        />
      </div>

      {/* Khu vực 2 — Phiếu Check-in Tháng */}
      <MonthlyCheckInCard
        year={year}
        selectedMonth={selectedMonth}
        currentMonth={currentYear === year ? currentMonth : null}
        savingsByMonth={savingsByMonth}
        defaultFixedExpenses={settings.fixedExpenses}
        savingRanks={settings.savingRanks}
        saving={saving}
        isPreviewMode={isPreviewMode}
        onSelectMonth={setSelectedMonthOverride}
        onSaveCheckIn={saveMonthCheckIn}
        onDeleteCheckIn={deleteMonthCheckIn}
      />
    </div>
  );
}
