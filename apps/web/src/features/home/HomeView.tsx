"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Calendar,
  Check,
  CornerDownRight,
  Image as ImageIcon,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { useClientNow, useYear } from "@/contexts/YearContext";
import { formatMonthName, formatMonthShort, type TranslationKey } from "@/i18n";
import {
  calculateGoalCompletion,
  calculateYearTimeProgress,
} from "@/lib/domain";
import type {
  GoalCategory,
  GoalStatus,
  SavingRank,
  YearlyGoal,
} from "@/types/domain";
import { GOAL_CATEGORIES, GoalModal } from "./GoalModal";
import {
  useYearGoals,
  useYearSavings,
  type GoalInput,
} from "./useHomeData";

const CATEGORY_DOT_CLASS: Record<GoalCategory, string> = {
  study: "bg-cat-study",
  health: "bg-cat-health",
  saving: "bg-cat-saving",
  other: "bg-cat-other",
};

const RANK_PILL_META: Record<
  SavingRank,
  { labelKey: TranslationKey; pillClass: string }
> = {
  none: {
    labelKey: "saving.rank.noneShort",
    pillClass:
      "border border-outline-variant bg-transparent text-on-surface-variant",
  },
  bronze: {
    labelKey: "saving.rank.bronzeShort",
    pillClass:
      "bg-[var(--pastel-coral-bg)] text-[var(--pastel-coral-fg)]",
  },
  silver: {
    labelKey: "saving.rank.silverShort",
    pillClass:
      "bg-[var(--pastel-blue-bg)] text-[var(--pastel-blue-fg)]",
  },
  gold: {
    labelKey: "saving.rank.goldShort",
    pillClass:
      "bg-[var(--pastel-amber-bg)] text-[var(--pastel-amber-fg)]",
  },
  diamond: {
    labelKey: "saving.rank.diamondShort",
    pillClass:
      "bg-[var(--pastel-green-bg)] text-[var(--pastel-green-fg)]",
  },
};

function StatusToggleButton({
  status,
  title,
  onClick,
}: {
  status: GoalStatus;
  title: string;
  onClick: () => void;
}) {
  const { t } = useLocale();
  const nextLabel =
    status === "todo"
      ? t("home.statusNextInProgress")
      : status === "in_progress"
        ? t("home.statusNextDone")
        : t("home.statusNextTodo");

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${title} — ${nextLabel}`}
      title={nextLabel}
      className={`mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-sm border transition-colors duration-120 cursor-pointer ${
        status === "done"
          ? "border-[var(--pastel-green-fg)] bg-[var(--pastel-green-bg)] text-[var(--pastel-green-fg)]"
          : status === "in_progress"
            ? "border-[var(--pastel-blue-fg)] bg-[var(--pastel-blue-bg)]"
            : "border-outline bg-transparent hover:border-on-surface"
      }`}
    >
      {status === "done" && <Check className="h-2.5 w-2.5 stroke-[3]" />}
      {status === "in_progress" && (
        <span className="h-1.5 w-1.5 rounded-full bg-cat-study" />
      )}
    </button>
  );
}

type ModalState =
  | { open: false }
  | { open: true; defaultMonth: number; editingGoal: YearlyGoal | null };

export function HomeView() {
  const { year } = useYear();
  const { locale, t } = useLocale();
  const clientNow = useClientNow();

  const {
    goals,
    loading: goalsLoading,
    error: goalsError,
    addGoal,
    updateGoal,
    cycleGoalStatus,
    rollOverGoalItem,
    deleteGoal,
  } = useYearGoals(year);

  const { savingsByMonth, error: savingsError } = useYearSavings(year);

  const [categoryFilter, setCategoryFilter] = useState<GoalCategory | "all">(
    "all"
  );
  const [modalState, setModalState] = useState<ModalState>({ open: false });
  const [notice, setNotice] = useState<string | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  const showNotice = (message: string) => {
    setNotice(message);
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setNotice(null);
    }, 3000);
  };

  const timeProgress = clientNow
    ? calculateYearTimeProgress(year, clientNow)
    : { percent: 0, isoWeek: 0, totalWeeks: 52 };

  const currentMonth =
    clientNow && clientNow.getFullYear() === year
      ? clientNow.getMonth() + 1
      : null;

  const yearCompletion = useMemo(() => calculateGoalCompletion(goals), [goals]);

  const goalsByMonth = useMemo(() => {
    const grouped: Record<number, YearlyGoal[]> = {};
    for (let m = 1; m <= 12; m += 1) {
      grouped[m] = [];
    }
    for (const goal of goals) {
      if (categoryFilter !== "all" && goal.category !== categoryFilter) {
        continue;
      }
      if (grouped[goal.month]) {
        grouped[goal.month].push(goal);
      }
    }
    return grouped;
  }, [goals, categoryFilter]);

  const allGoalsByMonthCounts = useMemo(() => {
    const counts: Record<number, { done: number; total: number }> = {};
    for (let m = 1; m <= 12; m += 1) {
      counts[m] = { done: 0, total: 0 };
    }
    for (const goal of goals) {
      const bucket = counts[goal.month];
      if (!bucket) continue;
      bucket.total += 1;
      if (goal.status === "done") bucket.done += 1;
    }
    return counts;
  }, [goals]);

  const openAddModal = (month: number) => {
    setModalState({ open: true, defaultMonth: month, editingGoal: null });
  };

  const openEditModal = (goal: YearlyGoal) => {
    setModalState({ open: true, defaultMonth: goal.month, editingGoal: goal });
  };

  const closeModal = () => {
    setModalState({ open: false });
  };

  const handleModalSubmit = async (input: GoalInput) => {
    if (modalState.open && modalState.editingGoal) {
      await updateGoal(modalState.editingGoal.id, input);
      showNotice(t("home.noticeUpdated", { title: input.title }));
    } else {
      await addGoal(input);
      showNotice(
        t("home.noticeAdded", { month: formatMonthName(locale, input.month, true) })
      );
    }
  };

  const handleRollOver = async (goal: YearlyGoal) => {
    const rolled = await rollOverGoalItem(goal);
    const monthName = formatMonthName(locale, rolled.month, true);
    const targetLabel =
      rolled.year !== goal.year ? `${monthName}/${rolled.year}` : monthName;
    showNotice(t("home.noticeRolled", { title: goal.title, target: targetLabel }));
  };

  const handleDelete = async (goal: YearlyGoal) => {
    await deleteGoal(goal.id);
    showNotice(t("home.noticeDeleted", { title: goal.title }));
  };

  return (
    <div className="flex flex-col gap-6 pb-8">
      {/* Header matching Stitch 01_web_home */}
      <header className="flex flex-col gap-6 pb-6 border-b border-outline-variant">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="font-editorial text-[28px] leading-[36px] md:text-[40px] md:leading-[48px] font-semibold tracking-tight text-on-surface">
              {t("home.title", { year })}
            </h1>
            <p className="text-sm text-on-surface-variant">
              {t("home.subtitle")}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/wallpaper"
              className="inline-flex items-center justify-center gap-2 rounded bg-primary px-4 py-2 text-[13px] font-semibold text-on-primary transition-opacity duration-120 hover:opacity-90"
            >
              <ImageIcon className="h-4 w-4" />
              <span>{t("home.exportWallpaper")}</span>
            </Link>
          </div>
        </div>

        {/* Single Unified Parallel Progress Comparison Bar */}
        <section
          aria-label={t("home.yearProgressAria")}
          className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded border border-outline-variant bg-surface-low"
        >
          <div className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[13px] font-semibold text-on-surface">
                {t("home.timeElapsed")}
              </span>
              <span className="tabular-metric text-xs text-on-surface-variant">
                {t("home.weekProgress", {
                  percent: timeProgress.percent,
                  isoWeek: timeProgress.isoWeek,
                  totalWeeks: timeProgress.totalWeeks,
                })}
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-surface-highest overflow-hidden">
              <div
                className="h-full rounded-full bg-on-surface-variant transition-all duration-150"
                style={{ width: `${timeProgress.percent}%` }}
              />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[13px] font-semibold text-on-surface">
                {t("home.goalsCompleted")}
              </span>
              <span className="tabular-metric text-xs text-[var(--pastel-green-fg)]">
                {t("home.goalsCompletedDetail", {
                  percent: yearCompletion.percent,
                  completed: yearCompletion.completed,
                  total: yearCompletion.total,
                })}
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-surface-highest overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--pastel-green-fg)] transition-all duration-200"
                style={{ width: `${yearCompletion.percent}%` }}
              />
            </div>
          </div>
        </section>
      </header>

      {(goalsError || savingsError) && (
        <div className="flex items-center gap-2 rounded border border-error/40 bg-error-container px-4 py-2.5 text-xs text-on-error-container">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{goalsError ?? savingsError}</span>
        </div>
      )}

      {/* Seamless 4x3 Notion Calendar Matrix matching Stitch */}
      <section
        aria-label={t("home.calendarAria")}
        className="flex flex-col rounded-md border border-outline-variant bg-surface-low overflow-hidden"
      >
        {/* Calendar Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b border-outline-variant bg-surface-container">
          <div className="flex flex-wrap items-center gap-2">
            <Calendar className="h-4 w-4 text-on-surface" />
            <h2 className="font-editorial text-lg font-semibold text-on-surface">
              {t("home.calendarTitle", { year })}
            </h2>
            <span className="tabular-metric px-2 py-0.5 rounded-full border border-outline-variant text-xs text-on-surface-variant">
              {t("home.twelveMonths")}
            </span>

            {/* Subtle inline category filter */}
            <div className="ml-2 hidden sm:flex items-center gap-1">
              <button
                type="button"
                onClick={() => setCategoryFilter("all")}
                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                  categoryFilter === "all"
                    ? "bg-surface-highest text-on-surface border border-outline-variant"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {t("common.all")}
              </button>
              {GOAL_CATEGORIES.map((cat) => (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => setCategoryFilter(cat.value)}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                    categoryFilter === cat.value
                      ? "bg-surface-highest text-on-surface border border-outline-variant"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${cat.dotClass}`} />
                  {t(cat.labelKey)}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {notice && (
              <span
                role="status"
                className="rounded-full bg-[var(--pastel-green-bg)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--pastel-green-fg)]"
              >
                {notice}
              </span>
            )}
            {currentMonth && (
              <span className="tabular-metric px-2.5 py-0.5 rounded-full bg-[var(--pastel-blue-bg)] text-[var(--pastel-blue-fg)] text-xs">
                {t("home.currentMonthBadge", {
                  month: String(currentMonth).padStart(2, "0"),
                  year,
                })}
              </span>
            )}
          </div>
        </div>

        {/* 4x3 Hairline Matrix */}
        {goalsLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-px bg-outline-variant">
            {Array.from({ length: 12 }, (_, idx) => (
              <div
                key={idx}
                className="h-52 bg-surface-low p-4 animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-px bg-outline-variant">
            {Array.from({ length: 12 }, (_, idx) => {
              const month = idx + 1;
              const monthLabel = formatMonthName(locale, month, true);
              const monthGoals = goalsByMonth[month] ?? [];
              const counts = allGoalsByMonthCounts[month] ?? {
                done: 0,
                total: 0,
              };
              const isCurrent = currentMonth === month;
              const savingLog = savingsByMonth[month];
              const rankMeta = savingLog
                ? RANK_PILL_META[savingLog.rankSnapshot]
                : null;

              return (
                <article
                  key={month}
                  className={`flex min-h-[210px] flex-col justify-between p-4 transition-colors duration-120 ${
                    isCurrent
                      ? "bg-surface-container ring-1 ring-inset ring-cat-study/60"
                      : "bg-surface-low"
                  }`}
                >
                  <div>
                    {/* Cell Header */}
                    <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-outline-variant/60">
                      <div className="flex items-center gap-2 min-w-0">
                        <h3
                          className={`text-sm font-semibold ${
                            isCurrent ? "text-cat-study" : "text-on-surface"
                          }`}
                        >
                          {monthLabel}
                        </h3>
                        <span className="tabular-metric text-[11px] text-on-surface-variant">
                          {counts.done}/{counts.total}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {rankMeta && (
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${rankMeta.pillClass}`}
                          >
                            {t(rankMeta.labelKey)}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => openAddModal(month)}
                          aria-label={t("home.addGoalToMonth", { month: monthLabel })}
                          title={t("home.addGoalToMonth", { month: monthLabel })}
                          className="flex h-6 w-6 items-center justify-center rounded border border-outline-variant text-on-surface-variant hover:bg-surface-high hover:text-on-surface cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Goal Rows */}
                    {monthGoals.length === 0 ? (
                      <p className="mt-3 text-xs text-outline">
                        {t("home.noGoals")}
                      </p>
                    ) : (
                      <ul className="mt-2.5 space-y-2">
                        {monthGoals.map((goal) => {
                          const isDone = goal.status === "done";
                          return (
                            <li
                              key={goal.id}
                              className="group flex items-start justify-between gap-1.5 text-xs"
                            >
                              <div className="flex items-start gap-2 min-w-0 flex-1">
                                <StatusToggleButton
                                  status={goal.status}
                                  title={goal.title}
                                  onClick={() => void cycleGoalStatus(goal)}
                                />
                                <span
                                  className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${CATEGORY_DOT_CLASS[goal.category]}`}
                                />
                                <div className="min-w-0 flex-1">
                                  <button
                                    type="button"
                                    onClick={() => openEditModal(goal)}
                                    className={`block w-full text-left leading-snug break-words cursor-pointer ${
                                      isDone
                                        ? "line-through text-outline"
                                        : "text-on-surface hover:underline"
                                    }`}
                                  >
                                    {goal.title}
                                  </button>
                                  {goal.rolledFromMonth != null && (
                                    <span className="tabular-metric mt-0.5 inline-block rounded bg-[var(--pastel-amber-bg)] px-1.5 py-0.5 text-[10px] text-[var(--pastel-amber-fg)]">
                                      {t("home.rolledFrom", {
                                        month: formatMonthShort(
                                          locale,
                                          goal.rolledFromMonth
                                        ),
                                      })}
                                    </span>
                                  )}
                                </div>
                              </div>

                              <div className="flex shrink-0 items-center gap-0.5 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                                <button
                                  type="button"
                                  onClick={() => openEditModal(goal)}
                                  title={t("home.editGoal")}
                                  aria-label={t("home.editGoalAria", {
                                    title: goal.title,
                                  })}
                                  className="rounded p-1 text-outline hover:bg-surface-high hover:text-on-surface cursor-pointer"
                                >
                                  <Pencil className="h-3 w-3" />
                                </button>
                                {!isDone && (
                                  <button
                                    type="button"
                                    onClick={() => void handleRollOver(goal)}
                                    title={t("home.rollOver")}
                                    aria-label={t("home.rollOverAria", {
                                      title: goal.title,
                                    })}
                                    className="rounded p-1 text-outline hover:bg-surface-high hover:text-cat-saving cursor-pointer"
                                  >
                                    <CornerDownRight className="h-3 w-3" />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => void handleDelete(goal)}
                                  title={t("home.deleteGoal")}
                                  aria-label={t("home.deleteGoalAria", {
                                    title: goal.title,
                                  })}
                                  className="rounded p-1 text-outline hover:bg-surface-high hover:text-error cursor-pointer"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {modalState.open && (
        <GoalModal
          year={year}
          defaultMonth={modalState.defaultMonth}
          editingGoal={modalState.editingGoal}
          onClose={closeModal}
          onSubmit={handleModalSubmit}
          onDelete={
            modalState.editingGoal
              ? () => handleDelete(modalState.editingGoal!)
              : undefined
          }
        />
      )}
    </div>
  );
}
