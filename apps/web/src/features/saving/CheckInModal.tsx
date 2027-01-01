"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  Award,
  Info,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { formatMonthName } from "@/i18n";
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

interface CheckInModalProps {
  open: boolean;
  year: number;
  selectedMonth: number;
  savingsByMonth: Record<number, MonthlySavingLog>;
  defaultFixedExpenses: FixedExpenseItem[];
  defaultIncomeVnd: number;
  savingRanks: SavingRankThresholds;
  saving: boolean;
  onSelectMonth: (month: number) => void;
  onClose: () => void;
  onSaveCheckIn: (
    input: SaveMonthCheckInInput
  ) => Promise<{ ok: boolean; error?: string; log?: MonthlySavingLog }>;
  onDeleteCheckIn: (
    monthKey: string
  ) => Promise<{ ok: boolean; error?: string }>;
}

let modalExpenseCounter = 0;

function createFixedExpenseId(year: number, month: number): string {
  modalExpenseCounter += 1;
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return `fe-${year}-${month}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `fe-${year}-${month}-${modalExpenseCounter}`;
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

export function CheckInModal({
  open,
  year,
  selectedMonth,
  savingsByMonth,
  defaultFixedExpenses,
  defaultIncomeVnd,
  savingRanks,
  saving,
  onSelectMonth,
  onClose,
  onSaveCheckIn,
  onDeleteCheckIn,
}: CheckInModalProps) {
  const { locale, t } = useLocale();
  const activeKey = formatMonthKey(year, selectedMonth);
  const existingLog = savingsByMonth[selectedMonth];

  const [draft, setDraft] = useState<CheckInDraft | null>(null);
  const [newExpenseName, setNewExpenseName] = useState("");
  const [newExpenseAmount, setNewExpenseAmount] = useState("");
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const isEditing = Boolean(draft && draft.key === activeKey);

  const incomeInput = isEditing
    ? draft!.incomeInput
    : existingLog
      ? String(existingLog.income)
      : defaultIncomeVnd > 0
        ? String(defaultIncomeVnd)
        : "";
  const otherExpensesInput = isEditing
    ? draft!.otherExpensesInput
    : existingLog
      ? String(existingLog.otherExpenses)
      : "0";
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
  const displayedRank: SavingRank =
    existingLog && !isEditing ? existingLog.rankSnapshot : liveRank;
  const displayedStandardThreshold =
    existingLog && !isEditing
      ? existingLog.standardThresholdSnapshot
      : savingRanks.bronze;

  const snapshotDiffers = Boolean(
    existingLog &&
      (existingLog.standardThresholdSnapshot !== savingRanks.bronze ||
        calculateSavingRank(existingLog.savedAmount, savingRanks) !==
          existingLog.rankSnapshot)
  );

  const rankMeta = SAVING_RANK_META[displayedRank];
  const isNegative = savedAmount < 0;
  const progressPercent = calculateStandardProgressPercent(
    savedAmount,
    displayedStandardThreshold
  );
  const nextRankTarget = getNextRankTarget(displayedRank, savingRanks);
  const hasEmptyExpenseName = fixedExpenses.some((item) => !item.name.trim());
  const selectedMonthName = formatMonthName(locale, selectedMonth, true);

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

  const handleMonthChange = (nextMonth: number) => {
    setSubmitError(null);
    setConfirmDeleteKey(null);
    setNewExpenseName("");
    setNewExpenseAmount("");
    onSelectMonth(nextMonth);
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

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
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
      setSubmitError(result.error ?? t("checkIn.errSave"));
      return;
    }

    setDraft(null);
    setConfirmDeleteKey(null);
    onClose();
  };

  const handleDelete = async () => {
    if (confirmDeleteKey !== activeKey) {
      setConfirmDeleteKey(activeKey);
      return;
    }
    setSubmitError(null);
    const result = await onDeleteCheckIn(activeKey);
    if (!result.ok) {
      setSubmitError(result.error ?? t("checkIn.errDelete"));
      return;
    }
    setDraft(null);
    setConfirmDeleteKey(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="log-saving-modal-title"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-outline-variant bg-surface-low text-on-surface"
        onClick={(e) => e.stopPropagation()}
      >
        <form onSubmit={handleSubmit} className="flex flex-col gap-5 p-6">
          {/* Modal Header */}
          <div className="flex items-center justify-between border-b border-outline-variant pb-3">
            <div>
              <h3
                id="log-saving-modal-title"
                className="font-editorial text-xl font-semibold text-on-surface"
              >
                {t("checkIn.modalTitle")}
              </h3>
              <p className="mt-0.5 text-xs text-on-surface-variant">
                {t("checkIn.modalSubtitle")}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={t("common.close")}
              className="rounded p-1.5 text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {submitError && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded border border-error/40 bg-error-container px-3 py-2 text-xs text-on-error-container"
            >
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{submitError}</span>
            </div>
          )}

          {snapshotDiffers && !isEditing && (
            <div className="flex items-start gap-2 rounded border border-rank-gold/40 bg-[var(--pastel-amber-bg)] px-3 py-2.5 text-xs text-[var(--pastel-amber-fg)]">
              <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {t("checkIn.snapshotDiffNotice", {
                  month: selectedMonthName,
                  year,
                  oldThreshold: formatCompactVnd(
                    existingLog!.standardThresholdSnapshot
                  ),
                  newThreshold: formatCompactVnd(savingRanks.bronze),
                })}
              </span>
            </div>
          )}

          {/* Month + Income + Other Expenses */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="modal-saving-month-select"
                className="text-xs font-medium text-on-surface-variant"
              >
                {t("checkIn.monthLabel")}
              </label>
              <select
                id="modal-saving-month-select"
                value={selectedMonth}
                onChange={(e) => handleMonthChange(Number(e.target.value))}
                className="tabular-metric w-full rounded border border-outline-variant bg-surface-lowest px-3 py-2 text-sm text-on-surface focus:border-primary focus:outline-none"
              >
                {Array.from({ length: 12 }, (_, idx) => {
                  const m = idx + 1;
                  const logged = Boolean(savingsByMonth[m]);
                  return (
                    <option key={m} value={m}>
                      {formatMonthName(locale, m, true)}
                      {logged ? " ✓" : ""}
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="modal-saving-income"
                className="text-xs font-medium text-on-surface-variant"
              >
                {t("checkIn.incomeLabel")}
              </label>
              <input
                id="modal-saving-income"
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
                placeholder="32000000"
                className="tabular-metric w-full rounded border border-outline-variant bg-surface-lowest px-3 py-2 text-right text-sm text-on-surface focus:border-primary focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="modal-saving-other"
                className="text-xs font-medium text-on-surface-variant"
              >
                {t("checkIn.otherLabel")}
              </label>
              <input
                id="modal-saving-other"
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
                placeholder="0"
                className="tabular-metric w-full rounded border border-outline-variant bg-surface-lowest px-3 py-2 text-right text-sm text-on-surface focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          {/* Fixed Expenses Snapshot */}
          <div className="rounded border border-outline-variant bg-surface-container/50 p-3.5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-on-surface">
                  {t("checkIn.fixedHeader", { month: selectedMonthName })}{" "}
                  <span className="tabular-metric font-normal text-on-surface-variant">
                    {t("checkIn.fixedMeta", {
                      count: fixedExpenses.length,
                      total: formatVnd(fixedExpensesTotal),
                    })}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={handleReloadFromSettings}
                disabled={saving}
                className="inline-flex items-center gap-1 rounded border border-outline-variant bg-surface-lowest px-2.5 py-1 text-[11px] font-medium text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface cursor-pointer disabled:opacity-50"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                {t("checkIn.reloadFromSettings")}
              </button>
            </div>

            <div className="space-y-2">
              {fixedExpenses.map((item) => (
                <div
                  key={item.id}
                  className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_150px_auto] sm:items-center"
                >
                  <input
                    type="text"
                    aria-label={t("checkIn.expenseNameAria")}
                    value={item.name}
                    onChange={(e) =>
                      handleUpdateFixedExpense(item.id, {
                        name: e.target.value,
                      })
                    }
                    className={`w-full rounded border bg-surface-lowest px-2.5 py-1.5 text-xs text-on-surface focus:outline-none ${
                      !item.name.trim()
                        ? "border-error"
                        : "border-outline-variant focus:border-primary"
                    }`}
                  />
                  <input
                    type="number"
                    min={0}
                    step={100000}
                    aria-label={t("checkIn.expenseAmountAria", {
                      name: item.name,
                    })}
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
                    className="tabular-metric w-full rounded border border-outline-variant bg-surface-lowest px-2.5 py-1.5 text-right text-xs text-on-surface focus:border-primary focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleDeleteFixedExpense(item.id)}
                    aria-label={t("saving.deleteItemAria", { name: item.name })}
                    className="inline-flex h-7 w-7 items-center justify-center rounded border border-outline-variant bg-surface-lowest text-on-surface-variant hover:border-error/60 hover:text-error cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}

              {/* Add item row */}
              <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-[1fr_150px_auto] sm:items-center">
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
                  placeholder={t("checkIn.addExpensePlaceholder")}
                  className="w-full rounded border border-outline-variant bg-surface-lowest px-2.5 py-1.5 text-xs text-on-surface placeholder:text-outline focus:border-primary focus:outline-none"
                />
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
                  placeholder={t("checkIn.amountPlaceholder")}
                  className="tabular-metric w-full rounded border border-outline-variant bg-surface-lowest px-2.5 py-1.5 text-right text-xs text-on-surface placeholder:text-outline focus:border-primary focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddFixedExpense}
                  disabled={
                    !newExpenseName.trim() || fixedExpenses.length >= 100
                  }
                  className="inline-flex h-7 items-center justify-center gap-1 rounded border border-outline-variant bg-surface-lowest px-2.5 text-xs font-medium text-on-surface hover:bg-surface-high cursor-pointer disabled:opacity-45"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  {t("common.add")}
                </button>
              </div>
            </div>
          </div>

          {/* Live Net Saving + Rank Preview */}
          <div
            className={`rounded-md border p-4 ${
              isNegative
                ? "border-[var(--pastel-coral-fg)]/45 bg-[var(--pastel-coral-bg)]"
                : "border-outline-variant bg-surface-lowest"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                  {t("checkIn.netSavingHeader", { month: selectedMonthName })}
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

              <div
                className={`inline-flex items-center gap-2 rounded border px-3 py-1.5 ${rankMeta.badgeClass}`}
              >
                <Award
                  className="h-4 w-4 shrink-0"
                  style={{
                    color: isNegative ? NEGATIVE_BAR_HEX : rankMeta.hex,
                  }}
                  aria-hidden="true"
                />
                <div className="leading-tight">
                  <p className="text-xs font-semibold">{t(rankMeta.labelKey)}</p>
                  <p className="text-[10px] opacity-80">
                    {t(rankMeta.subtitleKey)}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-3 border-t border-outline-variant/60 pt-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-on-surface-variant">
                  {displayedRank === "none"
                    ? t("checkIn.progressToStandard", {
                        threshold: formatCompactVnd(displayedStandardThreshold),
                      })
                    : nextRankTarget
                      ? t("checkIn.nextRank", {
                          label: t(nextRankTarget.labelKey),
                          threshold: formatCompactVnd(nextRankTarget.threshold),
                        })
                      : t("checkIn.maxRankReached")}
                </span>
                <span className="tabular-metric font-semibold text-on-surface">
                  {progressPercent}%
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-surface-highest">
                <div
                  className="h-full rounded-full transition-all duration-150"
                  style={{
                    width: `${progressPercent}%`,
                    backgroundColor: isNegative
                      ? NEGATIVE_BAR_HEX
                      : displayedRank === "none"
                        ? SAVING_RANK_META.bronze.hex
                        : rankMeta.hex,
                  }}
                />
              </div>
            </div>
          </div>

          {/* Modal Footer Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div>
              {existingLog && (
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded border border-error/40 px-3 py-2 text-xs font-medium text-error transition-colors hover:bg-error-container cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {confirmDeleteKey === activeKey
                    ? t("checkIn.confirmDelete")
                    : t("checkIn.deleteCheckIn")}
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded border border-outline-variant bg-surface-container px-4 py-2 text-xs font-semibold text-on-surface transition-colors hover:bg-surface-high cursor-pointer"
              >
                {t("common.cancel")}
              </button>
              <button
                type="submit"
                disabled={saving || hasEmptyExpenseName}
                className="rounded bg-primary px-4 py-2 text-xs font-semibold text-on-primary transition-opacity hover:opacity-90 cursor-pointer disabled:cursor-not-allowed disabled:opacity-45"
              >
                {saving ? t("common.saving") : t("checkIn.saveAndRank")}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
