"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Trash2, X } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { formatMonthName, formatMonthShort, type TranslationKey } from "@/i18n";
import type { GoalCategory, GoalStatus, YearlyGoal } from "@/types/domain";
import type { GoalInput } from "./useHomeData";

export const GOAL_CATEGORIES: Array<{
  value: GoalCategory;
  labelKey: TranslationKey;
  dotClass: string;
}> = [
  { value: "study", labelKey: "category.study", dotClass: "bg-cat-study" },
  { value: "health", labelKey: "category.health", dotClass: "bg-cat-health" },
  { value: "saving", labelKey: "category.saving", dotClass: "bg-cat-saving" },
  { value: "other", labelKey: "category.other", dotClass: "bg-cat-other" },
];

export const GOAL_STATUSES: Array<{
  value: GoalStatus;
  labelKey: TranslationKey;
}> = [
  { value: "todo", labelKey: "goalModal.statusTodo" },
  { value: "in_progress", labelKey: "goalModal.statusInProgress" },
  { value: "done", labelKey: "goalModal.statusDone" },
];

interface GoalModalProps {
  year: number;
  defaultMonth: number;
  editingGoal: YearlyGoal | null;
  onClose: () => void;
  onSubmit: (input: GoalInput) => Promise<void>;
  onDelete?: (goalId: string) => Promise<void>;
}

export function GoalModal({
  year,
  defaultMonth,
  editingGoal,
  onClose,
  onSubmit,
  onDelete,
}: GoalModalProps) {
  const { locale, t } = useLocale();
  const [title, setTitle] = useState(editingGoal?.title ?? "");
  const [month, setMonth] = useState(editingGoal?.month ?? defaultMonth);
  const [category, setCategory] = useState<GoalCategory>(
    editingGoal?.category ?? "study"
  );
  const [status, setStatus] = useState<GoalStatus>(
    editingGoal?.status ?? "todo"
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setError(t("goalModal.errEmptyTitle"));
      return;
    }
    if (trimmed.length > 200) {
      setError(t("goalModal.errMaxTitle"));
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await onSubmit({
        title: trimmed,
        month,
        category,
        status,
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t("goalModal.errSave")
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteClick = async () => {
    if (!editingGoal || !onDelete) return;
    setSubmitting(true);
    try {
      await onDelete(editingGoal.id);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t("goalModal.errDelete")
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="goal-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-md border border-outline-variant bg-surface-high p-5">
        <div className="flex items-start justify-between gap-3 border-b border-outline-variant pb-3.5">
          <div>
            <h2
              id="goal-modal-title"
              className="font-editorial text-xl font-semibold text-on-surface"
            >
              {editingGoal ? t("goalModal.editTitle") : t("goalModal.addTitle")}
            </h2>
            <p className="mt-0.5 text-xs text-on-surface-variant">
              {t("goalModal.planYear", { year })}
              {editingGoal?.rolledFromMonth
                ? t("goalModal.rolledFrom", {
                    month: formatMonthShort(locale, editingGoal.rolledFromMonth),
                  })
                : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("common.close")}
            className="rounded border border-outline-variant bg-surface-container p-1.5 text-on-surface-variant hover:text-on-surface cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded border border-error/40 bg-error-container px-3 py-2 text-xs text-on-error-container"
            >
              {error}
            </div>
          )}

          {/* Title */}
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-on-surface-variant">
              {t("goalModal.titleLabel")}
            </span>
            <input
              type="text"
              autoFocus
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t("goalModal.titlePlaceholder")}
              className="w-full rounded border border-outline-variant bg-surface-container px-3 py-2 text-sm text-on-surface placeholder:text-outline focus:border-outline focus:outline-none"
            />
          </label>

          {/* Month */}
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-on-surface-variant">
              {t("goalModal.monthLabel")}
            </span>
            <select
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
              className="tabular-metric w-full rounded border border-outline-variant bg-surface-container px-3 py-2 text-sm text-on-surface focus:border-outline focus:outline-none"
            >
              {Array.from({ length: 12 }, (_, idx) => {
                const m = idx + 1;
                return (
                  <option key={m} value={m}>
                    {formatMonthName(locale, m)} / {year}
                  </option>
                );
              })}
            </select>
          </label>

          {/* Category */}
          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-on-surface-variant">
              {t("goalModal.categoryLabel")}
            </span>
            <div className="grid grid-cols-2 gap-2">
              {GOAL_CATEGORIES.map((item) => {
                const active = category === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setCategory(item.value)}
                    className={`flex items-center gap-2 rounded border px-3 py-2 text-left text-xs font-medium transition-colors duration-150 cursor-pointer ${
                      active
                        ? "border-primary bg-surface-highest text-on-surface"
                        : "border-outline-variant bg-surface-container text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    <span className={`h-2.5 w-2.5 rounded-full ${item.dotClass}`} />
                    <span>{t(item.labelKey)}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Status */}
          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-on-surface-variant">
              {t("goalModal.statusLabel")}
            </span>
            <div className="grid grid-cols-3 gap-2">
              {GOAL_STATUSES.map((item) => {
                const active = status === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setStatus(item.value)}
                    className={`rounded border px-2.5 py-1.5 text-center text-xs font-medium transition-colors duration-150 cursor-pointer ${
                      active
                        ? "border-primary bg-surface-highest text-on-surface"
                        : "border-outline-variant bg-surface-container text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    {t(item.labelKey)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Footer actions */}
          <div className="flex items-center justify-between gap-2 border-t border-outline-variant pt-4">
            {editingGoal && onDelete ? (
              <button
                type="button"
                onClick={handleDeleteClick}
                disabled={submitting}
                className="inline-flex items-center gap-1.5 rounded border border-error/40 bg-error-container/60 px-3 py-1.5 text-xs font-medium text-on-error-container hover:bg-error-container cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {t("common.delete")}
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="rounded border border-outline-variant bg-surface-container px-3.5 py-1.5 text-xs font-medium text-on-surface-variant hover:text-on-surface cursor-pointer"
              >
                {t("common.cancel")}
              </button>
              <button
                type="submit"
                disabled={submitting || !title.trim()}
                className="rounded bg-primary px-4 py-1.5 text-xs font-semibold text-on-primary transition-opacity duration-150 hover:opacity-90 cursor-pointer disabled:cursor-not-allowed disabled:opacity-45"
              >
                {submitting
                  ? t("common.saving")
                  : editingGoal
                    ? t("goalModal.update")
                    : t("goalModal.create")}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
