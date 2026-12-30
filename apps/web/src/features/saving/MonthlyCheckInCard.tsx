"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Award,
  Check,
  Info,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Wallet,
} from "lucide-react";
import {
  formatCompactVnd,
  formatVnd,
} from "@/features/settings/useUserSettings";
import {
  calculateFixedExpensesTotal,
  calculateSavedAmount,
  calculateSavingRank,
  calculateStandardProgressPercent,
} from "@/lib/domain";
import type {
  FixedExpenseItem,
  MonthlySavingLog,
  SavingRank,
  SavingRankThresholds,
} from "@/types/domain";
import {
  NEGATIVE_BAR_HEX,
  SAVING_RANK_META,
  formatMonthKey,
  getNextRankTarget,
} from "./rankMeta";
import type { SaveMonthCheckInInput } from "./useSavingData";

interface CheckInDraft {
  key: string;
  incomeInput: string;
  otherExpensesInput: string;
  fixedExpenses: FixedExpenseItem[];
}

interface MonthlyCheckInCardProps {
  year: number;
  selectedMonth: number;
  currentMonth: number | null;
  savingsByMonth: Record<number, MonthlySavingLog>;
  defaultFixedExpenses: FixedExpenseItem[];
  savingRanks: SavingRankThresholds;
  saving: boolean;
  isPreviewMode: boolean;
  onSelectMonth: (month: number) => void;
  onSaveCheckIn: (
    input: SaveMonthCheckInInput
  ) => Promise<{ ok: boolean; error?: string; log?: MonthlySavingLog }>;
  onDeleteCheckIn: (
    monthKey: string
  ) => Promise<{ ok: boolean; error?: string }>;
}

let localExpenseCounter = 0;

function createFixedExpenseId(year: number, month: number): string {
  localExpenseCounter += 1;
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `fe-${year}-${month}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `fe-${year}-${month}-${localExpenseCounter}`;
}

function cloneExpenses(items: FixedExpenseItem[]): FixedExpenseItem[] {
  return items.map((item) => ({ ...item }));
}

function parseNonNegativeNumber(raw: string): number {
  if (raw.trim() === "") return 0;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return Math.round(parsed);
}

export function MonthlyCheckInCard({
  year,
  selectedMonth,
  currentMonth,
  savingsByMonth,
  defaultFixedExpenses,
  savingRanks,
  saving,
  isPreviewMode,
  onSelectMonth,
  onSaveCheckIn,
  onDeleteCheckIn,
}: MonthlyCheckInCardProps) {
  const activeKey = formatMonthKey(year, selectedMonth);
  const existingLog = savingsByMonth[selectedMonth];

  const [draft, setDraft] = useState<CheckInDraft | null>(null);
  const [newExpenseName, setNewExpenseName] = useState("");
  const [newExpenseAmount, setNewExpenseAmount] = useState("");
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const isEditing = Boolean(draft && draft.key === activeKey);

  const incomeInput = isEditing
    ? draft!.incomeInput
    : existingLog
      ? String(existingLog.income)
      : "";
  const otherExpensesInput = isEditing
    ? draft!.otherExpensesInput
    : existingLog
      ? String(existingLog.otherExpenses)
      : "";
  const fixedExpenses = isEditing
    ? draft!.fixedExpenses
    : existingLog
      ? cloneExpenses(existingLog.fixedExpensesSnapshot)
      : cloneExpenses(defaultFixedExpenses);

  const incomeValue = parseNonNegativeNumber(incomeInput);
  const otherExpensesValue = parseNonNegativeNumber(otherExpensesInput);
  const fixedExpensesTotal = calculateFixedExpensesTotal(fixedExpenses);
  const savedAmount = calculateSavedAmount(
    incomeValue,
    fixedExpensesTotal,
    otherExpensesValue
  );

  const liveRank = calculateSavingRank(savedAmount, savingRanks);

  // Preserve saved snapshot immutability when viewing an unmodified checked-in month
  const displayedRank: SavingRank =
    existingLog && !isEditing ? existingLog.rankSnapshot : liveRank;
  const displayedStandardThreshold =
    existingLog && !isEditing
      ? existingLog.standardThresholdSnapshot
      : savingRanks.bronze;

  const snapshotThresholdDiffers = Boolean(
    existingLog &&
      existingLog.standardThresholdSnapshot !== savingRanks.bronze
  );
  const snapshotRankDiffersFromCurrentSettings = Boolean(
    existingLog &&
      !isEditing &&
      calculateSavingRank(existingLog.savedAmount, savingRanks) !==
        existingLog.rankSnapshot
  );

  const rankMeta = SAVING_RANK_META[displayedRank];
  const isNegative = savedAmount < 0;
  const progressPercent = calculateStandardProgressPercent(
    savedAmount,
    displayedStandardThreshold
  );
  const nextRankTarget = getNextRankTarget(displayedRank, savingRanks);

  const showToast = (message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3400);
  };

  const updateDraft = (updater: (current: CheckInDraft) => CheckInDraft) => {
    setSubmitError(null);
    setConfirmDeleteKey(null);
    setDraft((prev) => {
      const base: CheckInDraft =
        prev && prev.key === activeKey
          ? prev
          : {
              key: activeKey,
              incomeInput,
              otherExpensesInput,
              fixedExpenses: cloneExpenses(fixedExpenses),
            };
      return updater(base);
    });
  };

  const handleSelectMonth = (month: number) => {
    setSubmitError(null);
    setConfirmDeleteKey(null);
    setNewExpenseName("");
    setNewExpenseAmount("");
    onSelectMonth(month);
  };

  const handleReloadFromSettings = () => {
    updateDraft((prev) => ({
      ...prev,
      fixedExpenses: cloneExpenses(defaultFixedExpenses),
    }));
  };

  const handleAddFixedExpense = () => {
    const trimmedName = newExpenseName.trim();
    const numericAmount = Number(newExpenseAmount || "0");
    if (!trimmedName) return;
    if (!Number.isFinite(numericAmount) || numericAmount < 0) return;
    if (fixedExpenses.length >= 100) return;

    const newItem: FixedExpenseItem = {
      id: createFixedExpenseId(year, selectedMonth),
      name: trimmedName,
      amount: Math.round(numericAmount),
    };

    updateDraft((prev) => ({
      ...prev,
      fixedExpenses: [...prev.fixedExpenses, newItem],
    }));
    setNewExpenseName("");
    setNewExpenseAmount("");
  };

  const handleUpdateFixedExpense = (
    id: string,
    patch: Partial<Pick<FixedExpenseItem, "name" | "amount">>
  ) => {
    updateDraft((prev) => ({
      ...prev,
      fixedExpenses: prev.fixedExpenses.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    }));
  };

  const handleDeleteFixedExpense = (id: string) => {
    updateDraft((prev) => ({
      ...prev,
      fixedExpenses: prev.fixedExpenses.filter((item) => item.id !== id),
    }));
  };

  const handleDiscardEdits = () => {
    setDraft(null);
    setSubmitError(null);
    setConfirmDeleteKey(null);
  };

  const handleSave = async () => {
    setSubmitError(null);
    const result = await onSaveCheckIn({
      year,
      month: selectedMonth,
      income: incomeValue,
      fixedExpensesSnapshot: fixedExpenses,
      otherExpenses: otherExpensesValue,
      standardThresholdSnapshot: savingRanks.bronze,
      rankSnapshot: liveRank,
    });

    if (!result.ok) {
      setSubmitError(result.error ?? "Không thể lưu check-in tháng này.");
      return;
    }

    setDraft(null);
    setConfirmDeleteKey(null);
    showToast(
      `Đã lưu Check-in Tháng ${selectedMonth}/${year} (${SAVING_RANK_META[liveRank].label})${
        isPreviewMode ? " — Preview cục bộ." : " lên Firestore."
      }`
    );
  };

  const handleDelete = async () => {
    if (confirmDeleteKey !== activeKey) {
      setConfirmDeleteKey(activeKey);
      return;
    }
    setSubmitError(null);
    const result = await onDeleteCheckIn(activeKey);
    if (!result.ok) {
      setSubmitError(result.error ?? "Không thể xóa check-in tháng này.");
      return;
    }
    setDraft(null);
    setConfirmDeleteKey(null);
    showToast(`Đã xóa dữ liệu Check-in Tháng ${selectedMonth}/${year}.`);
  };

  const hasEmptyExpenseName = fixedExpenses.some((item) => !item.name.trim());

  return (
    <section className="rounded-md border border-outline-variant bg-surface-container p-5">
      {/* Section Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-outline-variant/70 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-editorial text-xl font-semibold text-on-surface">
              Phiếu Check-in Tháng {selectedMonth}/{year}
            </h2>
            {existingLog ? (
              <span
                className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-xs font-medium ${
                  SAVING_RANK_META[existingLog.rankSnapshot].badgeClass
                }`}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{
                    backgroundColor:
                      existingLog.savedAmount < 0
                        ? NEGATIVE_BAR_HEX
                        : SAVING_RANK_META[existingLog.rankSnapshot].hex,
                  }}
                />
                Đã check-in · {SAVING_RANK_META[existingLog.rankSnapshot].label}
              </span>
            ) : (
              <span className="inline-flex items-center rounded border border-outline-variant bg-surface-low px-2 py-0.5 text-xs text-outline">
                Chưa check-in
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-on-surface-variant">
            Nhập thu nhập và rà soát bản sao khoản cố định riêng cho Tháng{" "}
            {selectedMonth}. Mọi chỉnh sửa khoản cố định ở đây không làm thay
            đổi Cài đặt gốc.
          </p>
        </div>

        {isEditing && (
          <button
            type="button"
            onClick={handleDiscardEdits}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded border border-outline-variant bg-surface-low px-3 py-1.5 text-xs font-medium text-on-surface-variant transition-colors duration-150 hover:bg-surface-high hover:text-on-surface cursor-pointer disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Hoàn tác thay đổi
          </button>
        )}
      </div>

      {/* Month Selector Pill Strip (T1..T12) */}
      <div className="mt-4">
        <div
          className="grid grid-cols-4 gap-1.5 sm:grid-cols-6 lg:grid-cols-12"
          role="tablist"
          aria-label="Chọn tháng check-in"
        >
          {Array.from({ length: 12 }, (_, idx) => {
            const month = idx + 1;
            const log = savingsByMonth[month];
            const isSelected = month === selectedMonth;
            const isCurrent = currentMonth === month;
            const dotColor = log
              ? log.savedAmount < 0
                ? NEGATIVE_BAR_HEX
                : SAVING_RANK_META[log.rankSnapshot].hex
              : undefined;

            return (
              <button
                key={month}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => handleSelectMonth(month)}
                className={`flex items-center justify-center gap-1.5 rounded border px-2 py-2 text-xs font-medium transition-colors duration-150 cursor-pointer ${
                  isSelected
                    ? "border-on-surface bg-surface-highest text-on-surface"
                    : "border-outline-variant bg-surface-low text-on-surface-variant hover:bg-surface-high hover:text-on-surface"
                }`}
              >
                <span className="tabular-metric">T{month}</span>
                {dotColor ? (
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: dotColor }}
                    title={
                      log
                        ? `${SAVING_RANK_META[log.rankSnapshot].label} (${formatCompactVnd(log.savedAmount)})`
                        : undefined
                    }
                  />
                ) : isCurrent ? (
                  <span
                    className="h-1.5 w-1.5 shrink-0 rounded-full border border-outline"
                    title="Tháng hiện tại"
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {/* Feedback Banners */}
      {toastMessage && (
        <div
          role="status"
          className="mt-4 flex items-center gap-2 rounded-md border border-cat-health/50 bg-[var(--pastel-green-bg)] px-4 py-2.5 text-xs font-medium text-[var(--pastel-green-fg)]"
        >
          <Check className="h-4 w-4 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {submitError && (
        <div
          role="alert"
          className="mt-4 flex items-center gap-2 rounded-md border border-error/40 bg-error-container px-4 py-2.5 text-xs text-on-error-container"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{submitError}</span>
        </div>
      )}

      {/* Snapshot Immutability Notice */}
      {existingLog &&
        (snapshotThresholdDiffers || snapshotRankDiffersFromCurrentSettings) && (
          <div className="mt-4 flex items-start gap-2.5 rounded-md border border-rank-gold/40 bg-[var(--pastel-amber-bg)] px-4 py-3 text-xs text-[var(--pastel-amber-fg)]">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            <div className="space-y-0.5">
              <p className="font-semibold">
                Bản lưu lịch sử (Snapshot) khác với cấu hình Rank hiện tại
              </p>
              <p className="opacity-90">
                Tháng {selectedMonth}/{year} đã được chốt với mốc chuẩn{" "}
                <span className="tabular-metric font-semibold">
                  {formatVnd(existingLog.standardThresholdSnapshot)}
                </span>{" "}
                (Rank:{" "}
                <strong>
                  {SAVING_RANK_META[existingLog.rankSnapshot].label}
                </strong>
                ). Cài đặt hiện tại có mốc chuẩn{" "}
                <span className="tabular-metric font-semibold">
                  {formatVnd(savingRanks.bronze)}
                </span>
                .{" "}
                {isEditing
                  ? "Khi bấm Lưu, tháng này sẽ được cập nhật theo mốc Rank hiện tại."
                  : "Lịch sử Rank được giữ nguyên cho đến khi bạn lưu lại phiếu check-in."}
              </p>
            </div>
          </div>
        )}

      {/* 2-Column Check-in Workspace */}
      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Column: Month-Scoped Fixed Expenses Snapshot */}
        <div className="flex flex-col rounded-md border border-outline-variant bg-surface-low p-4 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-outline-variant/70 pb-3">
            <div className="flex items-start gap-2">
              <Wallet className="mt-0.5 h-4 w-4 shrink-0 text-on-surface-variant" />
              <div>
                <h3 className="text-sm font-semibold text-on-surface">
                  Khoản cố định riêng Tháng {selectedMonth}
                </h3>
                <p className="mt-0.5 text-[11px] text-outline">
                  {existingLog && !isEditing
                    ? `Đang xem bản snapshot đã lưu (${fixedExpenses.length}/100 khoản).`
                    : `Bản sao độc lập cho Tháng ${selectedMonth} (${fixedExpenses.length}/100 khoản) — không sửa Cài đặt.`}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleReloadFromSettings}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded border border-outline-variant bg-surface-container px-2.5 py-1.5 text-xs font-medium text-on-surface-variant transition-colors duration-150 hover:bg-surface-high hover:text-on-surface cursor-pointer disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Tải lại từ Cài đặt
            </button>
          </div>

          <div className="mt-3 flex-1 space-y-2">
            {fixedExpenses.length === 0 ? (
              <p className="rounded border border-dashed border-outline-variant bg-surface-container/60 px-4 py-5 text-center text-xs text-outline">
                Chưa có khoản cố định nào cho Tháng {selectedMonth}. Thêm bên
                dưới hoặc bấm &ldquo;Tải lại từ Cài đặt&rdquo;.
              </p>
            ) : (
              fixedExpenses.map((item) => (
                <div
                  key={item.id}
                  className="grid grid-cols-1 gap-2 rounded border border-outline-variant bg-surface-container p-2 sm:grid-cols-[1fr_170px_auto] sm:items-center"
                >
                  <input
                    type="text"
                    aria-label="Tên khoản cố định tháng"
                    value={item.name}
                    onChange={(e) =>
                      handleUpdateFixedExpense(item.id, {
                        name: e.target.value,
                      })
                    }
                    placeholder="Tên khoản cố định"
                    className={`w-full rounded border bg-surface-low px-2.5 py-1.5 text-sm text-on-surface placeholder:text-outline focus:outline-none ${
                      !item.name.trim()
                        ? "border-error focus:border-error"
                        : "border-outline-variant focus:border-outline"
                    }`}
                  />
                  <div className="relative">
                    <input
                      type="number"
                      min={0}
                      step={100000}
                      aria-label={`Số tiền cho ${item.name || "khoản cố định"}`}
                      value={item.amount}
                      onChange={(e) => {
                        const val =
                          e.target.value === "" ? 0 : Number(e.target.value);
                        handleUpdateFixedExpense(item.id, {
                          amount:
                            Number.isFinite(val) && val >= 0
                              ? Math.round(val)
                              : 0,
                        });
                      }}
                      className="tabular-metric w-full rounded border border-outline-variant bg-surface-low py-1.5 pl-2.5 pr-7 text-right text-sm text-on-surface focus:border-outline focus:outline-none"
                    />
                    <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-outline">
                      ₫
                    </span>
                  </div>
                  <div className="flex items-center justify-between sm:justify-end">
                    <span className="tabular-metric text-xs text-outline sm:hidden">
                      {formatVnd(item.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteFixedExpense(item.id)}
                      aria-label={`Xóa ${item.name}`}
                      title="Xóa khỏi tháng này"
                      className="inline-flex h-8 w-8 items-center justify-center rounded border border-outline-variant bg-surface-low text-on-surface-variant transition-colors duration-150 hover:border-error/60 hover:text-error cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}

            {/* Add new expense to this month's snapshot */}
            <div className="grid grid-cols-1 gap-2 rounded border border-outline-variant bg-surface-high/60 p-2 sm:grid-cols-[1fr_170px_auto] sm:items-center">
              <input
                type="text"
                value={newExpenseName}
                onChange={(e) => setNewExpenseName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddFixedExpense();
                  }
                }}
                placeholder="Thêm khoản riêng tháng này (VD: Về quê...)"
                className="w-full rounded border border-outline-variant bg-surface-container px-2.5 py-1.5 text-sm text-on-surface placeholder:text-outline focus:border-outline focus:outline-none"
              />
              <div className="relative">
                <input
                  type="number"
                  min={0}
                  step={100000}
                  value={newExpenseAmount}
                  onChange={(e) => setNewExpenseAmount(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddFixedExpense();
                    }
                  }}
                  placeholder="Số tiền (VND)"
                  className="tabular-metric w-full rounded border border-outline-variant bg-surface-container py-1.5 pl-2.5 pr-7 text-right text-sm text-on-surface placeholder:text-outline focus:border-outline focus:outline-none"
                />
                <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-outline">
                  ₫
                </span>
              </div>
              <button
                type="button"
                onClick={handleAddFixedExpense}
                disabled={
                  !newExpenseName.trim() || fixedExpenses.length >= 100
                }
                className="inline-flex items-center justify-center gap-1 rounded border border-outline-variant bg-surface-container px-3 py-1.5 text-xs font-medium text-on-surface transition-colors duration-150 hover:bg-surface-high cursor-pointer disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Plus className="h-3.5 w-3.5" />
                Thêm
              </button>
            </div>
          </div>

          {/* Left Column Footer: Fixed Expenses Total */}
          <div className="mt-4 flex items-center justify-between border-t border-outline-variant/70 pt-3">
            <span className="text-xs font-medium text-on-surface-variant">
              Tổng cố định Tháng {selectedMonth}
            </span>
            <span className="tabular-metric text-base font-semibold text-on-surface">
              {formatVnd(fixedExpensesTotal)}
            </span>
          </div>
        </div>

        {/* Right Column: Saving Calculation & Rank Badge */}
        <div className="flex flex-col justify-between gap-4 rounded-md border border-outline-variant bg-surface-low p-4 lg:col-span-5">
          <div className="space-y-4">
            <div className="border-b border-outline-variant/70 pb-3">
              <h3 className="text-sm font-semibold text-on-surface">
                Tính toán Tiết kiệm &amp; Huy hiệu Rank
              </h3>
              <p className="mt-0.5 text-[11px] text-outline">
                Tiết kiệm = Thu nhập − Khoản cố định − Phát sinh khác
              </p>
            </div>

            {/* Income input */}
            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="saving-income-input"
                  className="text-xs font-medium text-on-surface"
                >
                  Tổng thu nhập tháng (VND)
                </label>
                <span className="tabular-metric text-[11px] text-outline">
                  {formatVnd(incomeValue)}
                </span>
              </div>
              <div className="relative mt-1.5">
                <input
                  id="saving-income-input"
                  type="number"
                  min={0}
                  step={500000}
                  value={incomeInput}
                  onChange={(e) =>
                    updateDraft((prev) => ({
                      ...prev,
                      incomeInput: e.target.value,
                    }))
                  }
                  placeholder="VD: 30000000"
                  className="tabular-metric w-full rounded border border-outline-variant bg-surface-container py-2 pl-3 pr-8 text-right text-sm font-medium text-on-surface placeholder:text-outline focus:border-outline focus:outline-none"
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-outline">
                  ₫
                </span>
              </div>
            </div>

            {/* Auto fixed expenses deduction */}
            <div className="flex items-center justify-between rounded border border-outline-variant/80 bg-surface-container px-3 py-2.5">
              <span className="text-xs text-on-surface-variant">
                − Tổng khoản cố định
              </span>
              <span className="tabular-metric text-sm font-semibold text-on-surface">
                −{formatVnd(fixedExpensesTotal)}
              </span>
            </div>

            {/* Other expenses input */}
            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="saving-other-expenses-input"
                  className="text-xs font-medium text-on-surface"
                >
                  Chi tiêu phát sinh khác (VND)
                </label>
                <span className="tabular-metric text-[11px] text-outline">
                  −{formatVnd(otherExpensesValue)}
                </span>
              </div>
              <div className="relative mt-1.5">
                <input
                  id="saving-other-expenses-input"
                  type="number"
                  min={0}
                  step={100000}
                  value={otherExpensesInput}
                  onChange={(e) =>
                    updateDraft((prev) => ({
                      ...prev,
                      otherExpensesInput: e.target.value,
                    }))
                  }
                  placeholder="VD: 3500000"
                  className="tabular-metric w-full rounded border border-outline-variant bg-surface-container py-2 pl-3 pr-8 text-right text-sm font-medium text-on-surface placeholder:text-outline focus:border-outline focus:outline-none"
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-outline">
                  ₫
                </span>
              </div>
            </div>

            {/* Live Computed Result Card */}
            <div
              className={`rounded-md border p-4 ${
                isNegative
                  ? "border-[var(--pastel-coral-fg)]/45 bg-[var(--pastel-coral-bg)]"
                  : "border-outline-variant bg-surface-container"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p
                    className={`text-[11px] uppercase tracking-wider ${
                      isNegative
                        ? "text-[var(--pastel-coral-fg)]/80"
                        : "text-outline"
                    }`}
                  >
                    Số tiền tiết kiệm được
                  </p>
                  <p
                    className={`tabular-metric mt-1 text-2xl font-semibold ${
                      isNegative
                        ? "text-[var(--pastel-coral-fg)]"
                        : "text-on-surface"
                    }`}
                  >
                    {formatVnd(savedAmount)}
                  </p>
                </div>

                {/* 5-Tier Rank Badge */}
                <div
                  className={`inline-flex items-center gap-2 rounded border px-2.5 py-1.5 ${rankMeta.badgeClass}`}
                >
                  <Award
                    className="h-4 w-4 shrink-0"
                    style={{
                      color: isNegative ? NEGATIVE_BAR_HEX : rankMeta.hex,
                    }}
                  />
                  <div className="leading-tight">
                    <p className="text-xs font-semibold">{rankMeta.label}</p>
                    <p className="text-[10px] opacity-80">
                      {rankMeta.subtitle}
                    </p>
                  </div>
                </div>
              </div>

              {/* Progress bar when Rank is Unranked ('none') */}
              {displayedRank === "none" ? (
                <div className="mt-3.5 border-t border-outline-variant/60 pt-3">
                  <div className="flex items-center justify-between text-xs">
                    <span
                      className={
                        isNegative
                          ? "text-[var(--pastel-coral-fg)]"
                          : "text-on-surface-variant"
                      }
                    >
                      Tiến độ tới mốc đạt chuẩn (
                      {formatCompactVnd(displayedStandardThreshold)})
                    </span>
                    <span
                      className={`tabular-metric font-semibold ${
                        isNegative
                          ? "text-[var(--pastel-coral-fg)]"
                          : "text-on-surface"
                      }`}
                    >
                      {progressPercent}%
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-surface-highest">
                    <div
                      className="h-full rounded-full transition-all duration-150"
                      style={{
                        width: `${progressPercent}%`,
                        backgroundColor: isNegative
                          ? NEGATIVE_BAR_HEX
                          : SAVING_RANK_META.bronze.hex,
                      }}
                    />
                  </div>
                  <p
                    className={`mt-1.5 text-[11px] ${
                      isNegative
                        ? "text-[var(--pastel-coral-fg)]"
                        : "text-outline"
                    }`}
                  >
                    {isNegative
                      ? `Đang âm ${formatVnd(Math.abs(savedAmount))} — cần thêm ${formatVnd(
                          displayedStandardThreshold - savedAmount
                        )} để đạt chuẩn.`
                      : `Còn thiếu ${formatVnd(
                          Math.max(0, displayedStandardThreshold - savedAmount)
                        )} để đạt Hạng Đồng.`}
                  </p>
                </div>
              ) : nextRankTarget && (!existingLog || isEditing) ? (
                <div className="mt-3 flex items-center justify-between border-t border-outline-variant/60 pt-2.5 text-[11px] text-outline">
                  <span>Mốc kế tiếp ({nextRankTarget.label})</span>
                  <span className="tabular-metric text-on-surface-variant">
                    còn{" "}
                    {formatVnd(
                      Math.max(0, nextRankTarget.threshold - savedAmount)
                    )}
                  </span>
                </div>
              ) : displayedRank === "diamond" ? (
                <p className="mt-3 border-t border-outline-variant/60 pt-2.5 text-[11px] text-[var(--pastel-blue-fg)]">
                  Đã chạm bậc cao nhất — Kim Cương!
                </p>
              ) : null}
            </div>
          </div>

          {/* Save & Delete Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-outline-variant/70 pt-3">
            {existingLog ? (
              <button
                type="button"
                onClick={handleDelete}
                disabled={saving}
                className={`inline-flex items-center gap-1.5 rounded border px-3 py-2 text-xs font-medium transition-colors duration-150 cursor-pointer disabled:opacity-50 ${
                  confirmDeleteKey === activeKey
                    ? "border-error bg-error-container text-on-error-container"
                    : "border-outline-variant bg-surface-container text-on-surface-variant hover:border-error/60 hover:text-error"
                }`}
              >
                <Trash2 className="h-3.5 w-3.5" />
                {confirmDeleteKey === activeKey
                  ? "Xác nhận xóa?"
                  : "Xóa check-in"}
              </button>
            ) : (
              <span className="text-[11px] text-outline">
                {isPreviewMode ? "Lưu cục bộ (Preview)" : "Đồng bộ Firestore"}
              </span>
            )}

            <button
              type="button"
              onClick={handleSave}
              disabled={saving || hasEmptyExpenseName}
              className="inline-flex items-center gap-2 rounded bg-primary px-4 py-2 text-sm font-semibold text-on-primary transition-opacity duration-150 hover:opacity-90 cursor-pointer disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Save className="h-4 w-4" />
              {saving
                ? "Đang lưu..."
                : `Lưu Check-in Tháng ${selectedMonth}`}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
