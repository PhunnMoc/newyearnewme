"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  Calendar,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Snowflake,
} from "lucide-react";
import { useYear } from "@/contexts/YearContext";
import { useUserSettings } from "@/features/settings/useUserSettings";
import {
  calculateHealthStreaks,
  getPreviousIsoWeekKey,
  parseIsoWeekKey,
} from "@/lib/domain";
import { HabitCards } from "./HabitCards";
import { RecentWeeksHistory } from "./RecentWeeksHistory";
import {
  createEmptyWeekLog,
  formatWeekDateRange,
  getNextIsoWeekKey,
  useHealthData,
} from "./useHealthData";
import { WeightChartCard } from "./WeightChartCard";

export function HealthView() {
  const { year } = useYear();
  const { settings } = useUserSettings();
  const {
    logs,
    logsByWeek,
    currentWeekKey,
    isClientReady,
    loading,
    saving,
    error,
    isPreviewMode,
    upsertWeekLog,
  } = useHealthData();

  const [selectedWeekKey, setSelectedWeekKey] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const activeWeekKey = selectedWeekKey ?? currentWeekKey;
  const isCurrentWeek = activeWeekKey === currentWeekKey;

  const activeParsed = useMemo(
    () => parseIsoWeekKey(activeWeekKey) ?? { isoYear: year, isoWeek: 1 },
    [activeWeekKey, year]
  );

  const activeLog = useMemo(
    () => logsByWeek.get(activeWeekKey) ?? createEmptyWeekLog(activeWeekKey),
    [logsByWeek, activeWeekKey]
  );

  const streaks = useMemo(
    () => calculateHealthStreaks(logs, currentWeekKey),
    [logs, currentWeekKey]
  );

  const activeDateRange = useMemo(
    () => formatWeekDateRange(activeWeekKey),
    [activeWeekKey]
  );

  const canGoNextWeek = activeWeekKey < currentWeekKey;

  const handlePrevWeek = () => {
    setActionError(null);
    setSelectedWeekKey(getPreviousIsoWeekKey(activeWeekKey));
  };

  const handleNextWeek = () => {
    if (!canGoNextWeek) return;
    setActionError(null);
    const nextKey = getNextIsoWeekKey(activeWeekKey);
    setSelectedWeekKey(nextKey >= currentWeekKey ? null : nextKey);
  };

  const handleJumpCurrentWeek = () => {
    setActionError(null);
    setSelectedWeekKey(null);
  };

  const handleSelectWeek = (weekKey: string) => {
    setActionError(null);
    setSelectedWeekKey(weekKey === currentWeekKey ? null : weekKey);
  };

  const runUpdate = async (
    updater: Parameters<typeof upsertWeekLog>[1]
  ): Promise<{ ok: boolean; error?: string }> => {
    setActionError(null);
    const res = await upsertWeekLog(activeWeekKey, updater);
    if (!res.ok) {
      setActionError(res.error ?? "Không thể cập nhật dữ liệu tuần này.");
    }
    return res;
  };

  const handleSetGymCount = (nextCount: number) => {
    void runUpdate((prev) => ({
      ...prev,
      gymCount: Math.max(0, Math.min(50, nextCount)),
      hasCheckedIn: true,
    }));
  };

  const handleAdjustGym = (delta: number) => {
    void runUpdate((prev) => ({
      ...prev,
      gymCount: Math.max(0, Math.min(50, prev.gymCount + delta)),
      hasCheckedIn: true,
    }));
  };

  const handleAdjustEatingOut = (delta: number) => {
    void runUpdate((prev) => ({
      ...prev,
      eatingOutCount: Math.max(0, Math.min(100, prev.eatingOutCount + delta)),
      hasCheckedIn: true,
    }));
  };

  const handleToggleCheckedIn = () => {
    void runUpdate((prev) => ({
      ...prev,
      hasCheckedIn: !prev.hasCheckedIn,
    }));
  };

  const handleToggleFrozen = () => {
    void runUpdate((prev) => ({
      ...prev,
      isFrozen: !prev.isFrozen,
    }));
  };

  const handleSaveWeight = (weightKg: number | undefined) => {
    return runUpdate((prev) => {
      const next = { ...prev };
      if (weightKg === undefined) {
        delete next.weightKg;
      } else {
        next.weightKg = weightKg;
      }
      return next;
    });
  };

  const combinedError = actionError ?? error;

  return (
    <div className="space-y-6 pb-8">
      {/* Header & ISO Week Navigator */}
      <header className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="tabular-metric text-xs uppercase tracking-widest text-on-surface-variant">
              Sức khỏe · Tuần ISO (T2 → CN)
            </p>
            <h1 className="font-editorial mt-1 text-3xl font-semibold tracking-tight text-on-surface">
              Sức khỏe & Streaks
            </h1>
            <p className="mt-1 text-sm text-on-surface-variant">
              Giữ kỷ luật Gym 3 buổi/tuần, giới hạn ăn ngoài ≤ 1 lần/tuần và
              theo dõi xu hướng cân nặng năm {year}.
            </p>
          </div>

          {isPreviewMode && (
            <span className="rounded-full border border-outline-variant bg-surface-container px-3 py-1 text-xs font-medium text-on-surface-variant">
              Local Preview
            </span>
          )}
        </div>

        {/* Week Switcher + Freeze Week Bar */}
        <div className="flex flex-col gap-3 rounded-md border border-outline-variant bg-surface-container p-4 xl:flex-row xl:items-center xl:justify-between">
          {/* ISO Week Switcher */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePrevWeek}
              aria-label="Tuần trước"
              className="inline-flex h-9 items-center gap-1 rounded border border-outline-variant bg-surface-low px-2.5 text-xs font-semibold text-on-surface transition-colors duration-150 hover:bg-surface-high cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
              Tuần trước
            </button>

            <div className="flex items-center gap-2 rounded border border-outline-variant bg-surface-low px-3 py-1.5">
              <Calendar className="h-3.5 w-3.5 text-on-surface-variant" />
              <span className="tabular-metric text-xs font-semibold text-on-surface">
                Tuần {activeParsed.isoWeek}
                {activeParsed.isoYear !== year
                  ? `/${activeParsed.isoYear}`
                  : ""}{" "}
                ({activeDateRange})
              </span>
              {isCurrentWeek ? (
                <span className="rounded-full border border-cat-health/40 bg-[var(--pastel-green-bg)] px-2 py-0.5 text-[10px] font-semibold text-[var(--pastel-green-fg)]">
                  Tuần hiện tại
                </span>
              ) : (
                <span className="rounded-full border border-cat-saving/40 bg-[var(--pastel-amber-bg)] px-2 py-0.5 text-[10px] font-semibold text-[var(--pastel-amber-fg)]">
                  Đang sửa tuần cũ
                </span>
              )}
            </div>

            {canGoNextWeek ? (
              <>
                <button
                  type="button"
                  onClick={handleNextWeek}
                  aria-label="Tuần sau"
                  className="inline-flex h-9 items-center gap-1 rounded border border-outline-variant bg-surface-low px-2.5 text-xs font-semibold text-on-surface transition-colors duration-150 hover:bg-surface-high cursor-pointer"
                >
                  Tuần sau
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleJumpCurrentWeek}
                  className="inline-flex h-9 items-center gap-1.5 rounded border border-outline-variant bg-surface-high px-2.5 text-xs font-semibold text-on-surface transition-colors duration-150 hover:opacity-90 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Tuần hiện tại
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled
                aria-label="Đang ở tuần hiện tại"
                className="inline-flex h-9 items-center gap-1 rounded border border-outline-variant bg-surface-low px-2.5 text-xs font-semibold text-on-surface-variant opacity-45 cursor-not-allowed"
              >
                Tuần hiện tại
                <ChevronRight className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Freeze Week Toggle */}
          <div className="flex flex-wrap items-center gap-3 border-t border-outline-variant pt-3 xl:border-t-0 xl:pt-0">
            <button
              type="button"
              onClick={handleToggleFrozen}
              aria-pressed={activeLog.isFrozen}
              className={`inline-flex h-9 items-center gap-2 rounded border px-3 text-xs font-semibold transition-colors duration-150 cursor-pointer ${
                activeLog.isFrozen
                  ? "border-[var(--pastel-blue-fg)]/50 bg-[var(--pastel-blue-bg)] text-[var(--pastel-blue-fg)]"
                  : "border-outline-variant bg-surface-low text-on-surface hover:bg-surface-high"
              }`}
            >
              <Snowflake className="h-3.5 w-3.5" />
              {activeLog.isFrozen
                ? "Đã đóng băng tuần (Nghỉ phép / Ốm)"
                : "Đóng băng tuần (Nghỉ phép / Ốm)"}
            </button>
            <span className="text-[11px] text-on-surface-variant">
              Không làm gãy streak và không cộng thêm.
            </span>
          </div>
        </div>
      </header>

      {/* Error Banner */}
      {combinedError && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-md border border-error/40 bg-error-container px-4 py-3 text-xs text-on-error-container"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{combinedError}</span>
        </div>
      )}

      {/* Loading skeleton when fetching Firestore initial snapshot */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="h-72 rounded-md border border-outline-variant bg-surface-container" />
          <div className="h-72 rounded-md border border-outline-variant bg-surface-container" />
        </div>
      ) : (
        <>
          {/* Khu vực 1: 2 Weekly Habit Cards */}
          <HabitCards
            log={activeLog}
            gymStreak={streaks.gymStreak}
            cleanEatingStreak={streaks.cleanEatingStreak}
            isCurrentWeek={isCurrentWeek}
            onSetGymCount={handleSetGymCount}
            onAdjustGym={handleAdjustGym}
            onAdjustEatingOut={handleAdjustEatingOut}
            onToggleCheckedIn={handleToggleCheckedIn}
          />

          {/* Khu vực 2: Weight Tracker & Recharts Line Chart */}
          <WeightChartCard
            year={year}
            logs={logs}
            activeLog={activeLog}
            isCurrentWeek={isCurrentWeek}
            isClientReady={isClientReady}
            weightGoal={settings.weightGoal}
            saving={saving}
            onSaveWeight={handleSaveWeight}
          />

          {/* Recent 6 Weeks History Strip */}
          <RecentWeeksHistory
            currentWeekKey={currentWeekKey}
            selectedWeekKey={activeWeekKey}
            logsByWeek={logsByWeek}
            onSelectWeek={handleSelectWeek}
          />
        </>
      )}
    </div>
  );
}
