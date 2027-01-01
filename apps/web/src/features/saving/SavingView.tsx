"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  AlertCircle,
  Award,
  CalendarCog,
  Flag,
  Plus,
  Trash2,
} from "lucide-react";
import { useClientNow, useYear } from "@/contexts/YearContext";
import {
  formatCompactVnd,
  useUserSettings,
} from "@/features/settings/useUserSettings";
import {
  calculateFixedExpensesTotal,
  calculateSavingYearSummary,
} from "@/lib/domain";
import { AddBucketModal } from "./AddBucketModal";
import { CheckInModal } from "./CheckInModal";
import { NEGATIVE_BAR_HEX, SAVING_RANK_META } from "./rankMeta";
import { useSavingData } from "./useSavingData";
import {
  useSavingBuckets,
  useSavingTargetConfig,
  type YearlySavingTarget,
} from "./useSavingExtras";

function formatMillions(vnd: number): string {
  if (!Number.isFinite(vnd)) return "0.0M";
  const m = vnd / 1_000_000;
  return `${m.toFixed(1)}M`;
}

function formatThresholdShort(vnd: number): string {
  if (!Number.isFinite(vnd)) return "0M";
  const m = vnd / 1_000_000;
  return Number.isInteger(m) ? `${m}M` : `${m.toFixed(1)}M`;
}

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
    saveMonthCheckIn,
    deleteMonthCheckIn,
  } = useSavingData(year);

  const defaultFixedLivingMillion = useMemo(() => {
    const total = calculateFixedExpensesTotal(settings.fixedExpenses);
    return Number((total / 1_000_000).toFixed(1));
  }, [settings.fixedExpenses]);

  const { target, saveTarget } = useSavingTargetConfig(
    year,
    defaultFixedLivingMillion
  );
  const { buckets, addBucket, adjustBucketCurrent, deleteBucket } =
    useSavingBuckets();

  const [showTargetForm, setShowTargetForm] = useState(true);
  const [targetDraft, setTargetDraft] = useState<{
    year: number;
    yearlyTarget: string;
    monthlyIncome: string;
    fixedLiving: string;
  } | null>(null);

  const [checkInModalOpen, setCheckInModalOpen] = useState(false);
  const [addBucketOpen, setAddBucketOpen] = useState(false);
  const [selectedMonthOverride, setSelectedMonthOverride] = useState<
    number | null
  >(null);

  const latestLoggedMonth = useMemo(() => {
    if (savings.length === 0) return null;
    return savings[savings.length - 1].month;
  }, [savings]);

  const defaultFocusMonth =
    currentYear === year && currentMonth
      ? currentMonth
      : (latestLoggedMonth ?? 1);

  const selectedMonth = selectedMonthOverride ?? defaultFocusMonth;

  const summary = useMemo(
    () => calculateSavingYearSummary(savings),
    [savings]
  );

  const isLoading = settingsLoading || savingsLoading;
  const combinedError = savingsError ?? settingsError;

  const activeTargetDraft =
    targetDraft && targetDraft.year === year
      ? targetDraft
      : {
          year,
          yearlyTarget: String(target.yearlyTargetMillion),
          monthlyIncome: String(target.monthlyIncomeMillion),
          fixedLiving: String(target.fixedLivingMillion),
        };

  const monthlyTargetMillion = target.yearlyTargetMillion / 12;
  const yearlyTargetVnd = target.yearlyTargetMillion * 1_000_000;
  const totalProgressPct =
    yearlyTargetVnd > 0
      ? Math.max(
          0,
          Math.min(100, Math.round((summary.totalSaved / yearlyTargetVnd) * 100))
        )
      : 0;

  // Focus month for "Hạng tháng hiện tại" & "Cấu trúc tháng"
  const focusLog = savingsByMonth[selectedMonth];
  const focusRank = focusLog ? focusLog.rankSnapshot : "none";
  const focusRankMeta = SAVING_RANK_META[focusRank];
  const focusMonthLabel = String(selectedMonth).padStart(2, "0");

  const elapsedMonths =
    currentYear === year && currentMonth
      ? Math.max(currentMonth, savings.length)
      : Math.max(savings.length, 12);

  // Breakdown values for Cấu trúc tháng {MM}
  const breakdownIncomeVnd = focusLog
    ? focusLog.income
    : target.monthlyIncomeMillion * 1_000_000;
  const breakdownFixedVnd = focusLog
    ? focusLog.fixedExpensesTotal
    : target.fixedLivingMillion * 1_000_000;
  const breakdownVarVnd = focusLog ? focusLog.otherExpenses : 0;
  const breakdownNetVnd = focusLog
    ? focusLog.savedAmount
    : breakdownIncomeVnd - breakdownFixedVnd - breakdownVarVnd;

  const handleSaveTarget = (e: FormEvent) => {
    e.preventDefault();
    const next: YearlySavingTarget = {
      yearlyTargetMillion: Number(activeTargetDraft.yearlyTarget) || 0,
      monthlyIncomeMillion: Number(activeTargetDraft.monthlyIncome) || 0,
      fixedLivingMillion: Number(activeTargetDraft.fixedLiving) || 0,
    };
    saveTarget(next);
    setTargetDraft(null);
  };

  const openCheckInForMonth = (month: number) => {
    setSelectedMonthOverride(month);
    setCheckInModalOpen(true);
  };

  if (isLoading) {
    return (
      <div className="space-y-6 pb-12">
        <div className="h-12 w-72 rounded bg-surface-container" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="h-28 rounded-lg border border-outline-variant bg-surface-low" />
          <div className="h-28 rounded-lg border border-outline-variant bg-surface-low" />
          <div className="h-28 rounded-lg border border-outline-variant bg-surface-low" />
        </div>
        <div className="h-80 rounded-lg border border-outline-variant bg-surface-low" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 pb-12">
      {/* Header */}
      <header className="flex flex-col justify-between gap-4 border-b border-outline-variant pb-6 md:flex-row md:items-end">
        <div className="flex flex-col gap-1.5">
          <h1 className="font-editorial text-balance text-[28px] font-semibold leading-tight tracking-tight text-on-surface md:text-[40px]">
            Tiết kiệm &amp; Tích lũy
          </h1>
          <p className="text-pretty text-sm text-on-surface-variant">
            Theo dõi tổng tích lũy 12 tháng, phân hạng kỷ luật từng tháng và các
            quỹ mục tiêu trong năm{" "}
            <span className="tabular-metric font-medium text-on-surface">
              {year}
            </span>
            .
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowTargetForm((prev) => !prev)}
            aria-expanded={showTargetForm}
            className="inline-flex items-center justify-center gap-2 rounded border border-outline-variant bg-surface-low px-4 py-2 text-xs font-semibold text-on-surface transition-colors duration-150 hover:bg-surface-container cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Flag className="h-4 w-4" aria-hidden="true" />
            <span>Thiết lập Target năm</span>
          </button>

          <button
            type="button"
            onClick={() => openCheckInForMonth(selectedMonth)}
            className="inline-flex items-center justify-center gap-2 rounded bg-primary px-4 py-2 text-xs font-semibold text-on-primary transition-opacity duration-150 hover:opacity-90 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Chốt sổ tháng</span>
          </button>
        </div>
      </header>

      {combinedError && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-error/40 bg-error-container px-4 py-3 text-sm text-on-error-container"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{combinedError}</span>
        </div>
      )}

      {/* Collapsible New Year Target & Fixed Living Cost Setup Form */}
      {showTargetForm && (
        <section
          aria-label="Thiết lập Target năm mới"
          className="flex flex-col gap-4 rounded-lg border border-outline-variant bg-surface-low p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CalendarCog
                className="h-4 w-4 text-cat-saving"
                aria-hidden="true"
              />
              <h2 className="text-sm font-semibold text-on-surface">
                Target năm mới {year} &amp; Tiền sống cố định
              </h2>
            </div>
            <span className="tabular-metric rounded bg-[var(--pastel-green-bg)] px-2.5 py-0.5 text-xs font-medium text-[var(--pastel-green-fg)]">
              Đã áp dụng · Chuẩn {monthlyTargetMillion.toFixed(1)}M/tháng
            </span>
          </div>

          <form
            onSubmit={handleSaveTarget}
            className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:grid-cols-4"
          >
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="target-year-input"
                className="text-xs font-medium text-on-surface-variant"
              >
                Target tích lũy năm (triệu)
              </label>
              <input
                id="target-year-input"
                type="number"
                step="5"
                min="0"
                value={activeTargetDraft.yearlyTarget}
                onChange={(e) =>
                  setTargetDraft({
                    ...activeTargetDraft,
                    yearlyTarget: e.target.value,
                  })
                }
                className="tabular-metric min-h-10 w-full rounded border border-outline-variant bg-surface-lowest px-3 py-1.5 text-sm text-on-surface focus:border-primary focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="target-income-input"
                className="text-xs font-medium text-on-surface-variant"
              >
                Thu nhập / tháng (triệu)
              </label>
              <input
                id="target-income-input"
                type="number"
                step="0.5"
                min="0"
                value={activeTargetDraft.monthlyIncome}
                onChange={(e) =>
                  setTargetDraft({
                    ...activeTargetDraft,
                    monthlyIncome: e.target.value,
                  })
                }
                className="tabular-metric min-h-10 w-full rounded border border-outline-variant bg-surface-lowest px-3 py-1.5 text-sm text-on-surface focus:border-primary focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="target-living-input"
                className="text-xs font-medium text-on-surface-variant"
              >
                Tiền sống cố định (triệu)
              </label>
              <input
                id="target-living-input"
                type="number"
                step="0.5"
                min="0"
                value={activeTargetDraft.fixedLiving}
                onChange={(e) =>
                  setTargetDraft({
                    ...activeTargetDraft,
                    fixedLiving: e.target.value,
                  })
                }
                className="tabular-metric min-h-10 w-full rounded border border-outline-variant bg-surface-lowest px-3 py-1.5 text-sm text-on-surface focus:border-primary focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="min-h-10 rounded bg-primary px-4 py-2 text-xs font-semibold text-on-primary transition-opacity duration-150 hover:opacity-90 cursor-pointer"
            >
              Lưu Target năm
            </button>
          </form>
        </section>
      )}

      {/* 3 Key Metric Cards */}
      <section
        aria-label="Tổng quan tiết kiệm"
        className="grid grid-cols-1 gap-4 md:grid-cols-3"
      >
        {/* Card 1: TỔNG TÍCH LŨY {year} */}
        <article className="flex flex-col gap-1.5 rounded-lg border border-outline-variant bg-surface-low p-4">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
            TỔNG TÍCH LŨY {year}
          </span>
          <div className="flex items-baseline gap-1.5">
            <span
              className={`tabular-metric text-2xl font-semibold ${
                summary.totalSaved < 0
                  ? "text-[var(--pastel-coral-fg)]"
                  : "text-on-surface"
              }`}
            >
              {formatMillions(summary.totalSaved)}
            </span>
            <span className="tabular-metric text-xs text-on-surface-variant">
              / {target.yearlyTargetMillion.toFixed(1)}M
            </span>
          </div>
          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-surface-highest">
            <div
              className="h-full rounded-full bg-cat-saving transition-all duration-200"
              style={{ width: `${totalProgressPct}%` }}
            />
          </div>
        </article>

        {/* Card 2: HẠNG THÁNG HIỆN TẠI */}
        <article className="flex flex-col gap-1.5 rounded-lg border border-outline-variant bg-surface-low p-4">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
            HẠNG THÁNG HIỆN TẠI
          </span>
          <div className="flex items-center gap-2">
            <Award
              className="h-5 w-5 shrink-0"
              style={{
                color:
                  focusLog && focusLog.savedAmount < 0
                    ? NEGATIVE_BAR_HEX
                    : focusRankMeta.hex,
              }}
              aria-hidden="true"
            />
            <span
              className="text-lg font-semibold"
              style={{
                color:
                  focusLog && focusLog.savedAmount < 0
                    ? NEGATIVE_BAR_HEX
                    : focusRank === "none"
                      ? undefined
                      : focusRankMeta.hex,
              }}
            >
              {focusLog ? focusRankMeta.label : "Chưa chốt sổ"}
            </span>
          </div>
          <span className="tabular-metric text-xs text-on-surface-variant">
            Tháng {focusMonthLabel} ·{" "}
            {focusLog ? formatMillions(focusLog.savedAmount) : "0.0M"} /{" "}
            {monthlyTargetMillion.toFixed(1)}M
          </span>
        </article>

        {/* Card 3: THÁNG ĐẠT CHUẨN */}
        <article className="flex flex-col gap-1.5 rounded-lg border border-outline-variant bg-surface-low p-4">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
            THÁNG ĐẠT CHUẨN
          </span>
          <div className="flex items-baseline gap-1.5">
            <span className="tabular-metric text-2xl font-semibold text-[var(--pastel-green-fg)]">
              {summary.standardMonthsCount}/{elapsedMonths}
            </span>
            <span className="text-xs text-on-surface-variant">
              tháng đã qua
            </span>
          </div>
          <span className="tabular-metric text-xs text-on-surface-variant">
            Chuỗi {summary.currentStandardStreak} tháng liên tiếp
          </span>
        </article>
      </section>

      {/* Rank Tier Legend Strip */}
      <section
        aria-label="Thang hạng tích lũy"
        className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-outline-variant bg-surface-low p-4"
      >
        <span className="text-sm font-semibold text-on-surface">
          Thang hạng tháng
        </span>
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full bg-rank-unranked"
              aria-hidden="true"
            />
            <span className="tabular-metric text-xs text-on-surface-variant">
              Chưa hạng &lt;{formatThresholdShort(settings.savingRanks.bronze)}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full bg-rank-bronze"
              aria-hidden="true"
            />
            <span className="tabular-metric text-xs text-on-surface-variant">
              Đồng {formatThresholdShort(settings.savingRanks.bronze)}–
              {formatThresholdShort(settings.savingRanks.silver)}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full bg-rank-silver"
              aria-hidden="true"
            />
            <span className="tabular-metric text-xs text-on-surface-variant">
              Bạc {formatThresholdShort(settings.savingRanks.silver)}–
              {formatThresholdShort(settings.savingRanks.gold)}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full bg-rank-gold"
              aria-hidden="true"
            />
            <span className="tabular-metric text-xs font-medium text-on-surface">
              Vàng {formatThresholdShort(settings.savingRanks.gold)}–
              {formatThresholdShort(settings.savingRanks.diamond)}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full bg-rank-diamond"
              aria-hidden="true"
            />
            <span className="tabular-metric text-xs text-on-surface-variant">
              Kim Cương ≥{formatThresholdShort(settings.savingRanks.diamond)}
            </span>
          </div>
        </div>
      </section>

      {/* Main Split: 12-Month Matrix & Saving Buckets */}
      <section
        aria-label="Chi tiết 12 tháng và Quỹ mục tiêu"
        className="grid grid-cols-1 items-start gap-6 xl:grid-cols-3"
      >
        {/* Left (2 cols): 12-Month Matrix */}
        <div className="flex flex-col gap-4 rounded-lg border border-outline-variant bg-surface-low p-4 xl:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-editorial text-lg font-semibold text-on-surface">
              Ma trận tích lũy 12 tháng
            </h2>
            <span className="tabular-metric text-xs text-on-surface-variant">
              Chạm vào tháng để cập nhật
            </span>
          </div>

          <div className="grid grid-cols-2 gap-px overflow-hidden rounded border border-outline-variant bg-outline-variant sm:grid-cols-3 md:grid-cols-4">
            {Array.from({ length: 12 }, (_, idx) => {
              const month = idx + 1;
              const log = savingsByMonth[month];
              const isCurrent = currentYear === year && currentMonth === month;
              const isSelected = month === selectedMonth;
              const rank = log ? log.rankSnapshot : "none";
              const meta = SAVING_RANK_META[rank];
              const isNegative = Boolean(log && log.savedAmount < 0);

              return (
                <button
                  key={month}
                  type="button"
                  onClick={() => openCheckInForMonth(month)}
                  className={`flex min-h-[112px] flex-col justify-between gap-3 p-3.5 text-left transition-colors duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary ${
                    isSelected
                      ? "bg-surface-container"
                      : "bg-surface-lowest hover:bg-surface-container/70"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="tabular-metric flex items-center gap-1.5 text-xs font-medium text-on-surface-variant">
                      Tháng {String(month).padStart(2, "0")}
                      {isCurrent && (
                        <span
                          className="inline-block h-1.5 w-1.5 rounded-full bg-primary"
                          title="Tháng hiện tại"
                        />
                      )}
                    </span>

                    {log ? (
                      <span
                        className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-semibold ${meta.badgeClass}`}
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{
                            backgroundColor: isNegative
                              ? NEGATIVE_BAR_HEX
                              : meta.hex,
                          }}
                        />
                        {meta.shortLabel}
                      </span>
                    ) : (
                      <span className="tabular-metric text-[10px] text-outline">
                        Chưa chốt
                      </span>
                    )}
                  </div>

                  <div>
                    <p
                      className={`tabular-metric text-xl font-semibold ${
                        !log
                          ? "text-outline"
                          : isNegative
                            ? "text-[var(--pastel-coral-fg)]"
                            : "text-on-surface"
                      }`}
                    >
                      {log ? formatMillions(log.savedAmount) : "—"}
                    </p>
                    <p className="tabular-metric mt-0.5 text-[11px] text-on-surface-variant">
                      {log
                        ? `Thu ${formatCompactVnd(log.income)}`
                        : `Mục tiêu ${monthlyTargetMillion.toFixed(1)}M`}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Column: Quỹ mục tiêu & Cấu trúc tháng */}
        <div className="flex flex-col gap-4 xl:col-span-1">
          {/* Card 1: Quỹ mục tiêu */}
          <div className="flex flex-col gap-4 rounded-lg border border-outline-variant bg-surface-low p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-baseline gap-2">
                <h2 className="font-editorial text-lg font-semibold text-on-surface">
                  Quỹ mục tiêu
                </h2>
                <span className="tabular-metric text-xs text-on-surface-variant">
                  {buckets.length} quỹ
                </span>
              </div>
              <button
                type="button"
                onClick={() => setAddBucketOpen(true)}
                className="inline-flex items-center gap-1 rounded border border-outline-variant bg-surface-lowest px-2.5 py-1.5 text-xs font-semibold text-on-surface transition-colors hover:bg-surface-container cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Tạo quỹ</span>
              </button>
            </div>

            {buckets.length === 0 ? (
              <p className="rounded border border-dashed border-outline-variant bg-surface-lowest px-3 py-5 text-center text-xs text-on-surface-variant">
                Chưa có quỹ mục tiêu nào. Bấm &ldquo;+ Tạo quỹ&rdquo; để bắt
                đầu.
              </p>
            ) : (
              <div className="flex flex-col gap-3">
                {buckets.map((bucket) => {
                  const pct = Math.max(
                    0,
                    Math.min(
                      100,
                      Math.round(
                        (bucket.currentMillion / (bucket.targetMillion || 1)) *
                          100
                      )
                    )
                  );
                  return (
                    <div
                      key={bucket.id}
                      className="flex flex-col gap-2 rounded border border-outline-variant bg-surface-lowest p-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-on-surface">
                            {bucket.name}
                          </p>
                          <p className="tabular-metric text-xs text-on-surface-variant">
                            {bucket.currentMillion.toFixed(1)}M /{" "}
                            {bucket.targetMillion.toFixed(1)}M ({pct}%)
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => adjustBucketCurrent(bucket.id, 1)}
                            title="Nạp thêm 1 triệu"
                            className="tabular-metric rounded border border-outline-variant bg-surface-container px-1.5 py-0.5 text-[11px] font-medium text-on-surface hover:bg-surface-high cursor-pointer"
                          >
                            +1M
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteBucket(bucket.id)}
                            aria-label={`Xóa ${bucket.name}`}
                            title="Xóa quỹ"
                            className="inline-flex h-6 w-6 items-center justify-center rounded border border-outline-variant text-on-surface-variant hover:border-error/60 hover:text-error cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-highest">
                        <div
                          className="h-full rounded-full bg-cat-saving transition-all duration-200"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Card 2: Cấu trúc tháng {MM} */}
          <div className="flex flex-col gap-3 rounded-lg border border-outline-variant bg-surface-low p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-on-surface">
                Cấu trúc tháng {focusMonthLabel}
              </h2>
              <span className="tabular-metric text-xs font-medium text-[var(--pastel-green-fg)]">
                Đồng bộ Android
              </span>
            </div>

            <ul className="flex flex-col gap-2">
              <li className="flex items-center justify-between rounded border border-outline-variant bg-surface-lowest px-3 py-2">
                <span className="text-xs text-on-surface-variant">
                  Thu nhập dự kiến
                </span>
                <span className="tabular-metric text-xs font-medium text-on-surface">
                  {formatMillions(breakdownIncomeVnd)}
                </span>
              </li>

              <li className="flex items-center justify-between rounded border border-outline-variant bg-surface-lowest px-3 py-2">
                <span className="text-xs text-on-surface-variant">
                  Tiền sống cố định
                </span>
                <span className="tabular-metric text-xs font-medium text-on-surface">
                  −{formatMillions(breakdownFixedVnd)}
                </span>
              </li>

              <li className="flex items-center justify-between rounded border border-outline-variant bg-surface-lowest px-3 py-2">
                <span className="text-xs text-on-surface-variant">
                  Biến động (Android)
                </span>
                <span className="tabular-metric text-xs font-medium text-[var(--pastel-coral-fg)]">
                  {breakdownVarVnd > 0
                    ? `−${formatMillions(breakdownVarVnd)}`
                    : "0.0M"}
                </span>
              </li>

              <li className="flex items-center justify-between rounded border border-outline-variant bg-surface-container px-3 py-2.5">
                <span className="text-sm font-semibold text-on-surface">
                  Tích lũy ròng
                </span>
                <span
                  className={`tabular-metric text-sm font-semibold ${
                    breakdownNetVnd < 0
                      ? "text-[var(--pastel-coral-fg)]"
                      : "text-[var(--pastel-green-fg)]"
                  }`}
                >
                  {formatMillions(breakdownNetVnd)}
                </span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Modal: Chốt sổ tiết kiệm tháng */}
      <CheckInModal
        open={checkInModalOpen}
        year={year}
        selectedMonth={selectedMonth}
        savingsByMonth={savingsByMonth}
        defaultFixedExpenses={settings.fixedExpenses}
        defaultIncomeVnd={Math.round(target.monthlyIncomeMillion * 1_000_000)}
        savingRanks={settings.savingRanks}
        saving={saving}
        onSelectMonth={setSelectedMonthOverride}
        onClose={() => setCheckInModalOpen(false)}
        onSaveCheckIn={saveMonthCheckIn}
        onDeleteCheckIn={deleteMonthCheckIn}
      />

      {/* Modal: Tạo quỹ mục tiêu mới */}
      <AddBucketModal
        open={addBucketOpen}
        onClose={() => setAddBucketOpen(false)}
        onCreate={addBucket}
      />
    </div>
  );
}
