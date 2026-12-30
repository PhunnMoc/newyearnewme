"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  CornerDownRight,
  Image as ImageIcon,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { useClientNow, useYear } from "@/contexts/YearContext";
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

const CATEGORY_LABEL: Record<GoalCategory, string> = {
  study: "Học tập",
  health: "Sức khỏe",
  saving: "Tiết kiệm",
  other: "Khác",
};

const RANK_BADGE_META: Record<
  SavingRank,
  { label: string; dotClass: string; pillClass: string }
> = {
  none: {
    label: "Chưa đạt",
    dotClass: "bg-rank-unranked",
    pillClass:
      "border-outline-variant bg-surface-low text-on-surface-variant",
  },
  bronze: {
    label: "Đồng",
    dotClass: "bg-rank-bronze",
    pillClass:
      "border-rank-bronze/40 bg-[var(--pastel-amber-bg)] text-[var(--pastel-amber-fg)]",
  },
  silver: {
    label: "Bạc",
    dotClass: "bg-rank-silver",
    pillClass:
      "border-rank-silver/50 bg-surface-highest text-on-surface",
  },
  gold: {
    label: "Vàng",
    dotClass: "bg-rank-gold",
    pillClass:
      "border-rank-gold/50 bg-[var(--pastel-amber-bg)] text-[var(--pastel-amber-fg)]",
  },
  diamond: {
    label: "Kim cương",
    dotClass: "bg-rank-diamond",
    pillClass:
      "border-rank-diamond/50 bg-[var(--pastel-blue-bg)] text-[var(--pastel-blue-fg)]",
  },
};

function formatCompactMoney(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? "-" : "";
  if (abs >= 1_000_000) {
    return `${sign}${(abs / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  }
  if (abs >= 1_000) {
    return `${sign}${Math.round(abs / 1_000)}k`;
  }
  return `${sign}${Math.round(abs)}`;
}

function StatusToggleButton({
  status,
  title,
  onClick,
}: {
  status: GoalStatus;
  title: string;
  onClick: () => void;
}) {
  const nextLabel =
    status === "todo"
      ? "Đánh dấu Đang chạy"
      : status === "in_progress"
        ? "Đánh dấu Hoàn thành"
        : "Đặt lại Chưa bắt đầu";

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${title} — ${nextLabel}`}
      title={nextLabel}
      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors duration-150 cursor-pointer ${
        status === "done"
          ? "border-cat-health bg-[var(--pastel-green-bg)] text-[var(--pastel-green-fg)]"
          : status === "in_progress"
            ? "border-cat-study bg-[var(--pastel-blue-bg)]"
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
    }, 3200);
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
      showNotice(`Đã cập nhật mục tiêu "${input.title}".`);
    } else {
      await addGoal(input);
      showNotice(`Đã thêm mục tiêu vào Tháng ${input.month}.`);
    }
  };

  const handleRollOver = async (goal: YearlyGoal) => {
    const rolled = await rollOverGoalItem(goal);
    const targetLabel =
      rolled.year !== goal.year
        ? `Tháng ${rolled.month}/${rolled.year}`
        : `Tháng ${rolled.month}`;
    showNotice(`Đã dời "${goal.title}" sang ${targetLabel}.`);
  };

  const handleDelete = async (goal: YearlyGoal) => {
    await deleteGoal(goal.id);
    showNotice(`Đã xóa mục tiêu "${goal.title}".`);
  };

  const paceDelta = yearCompletion.percent - timeProgress.percent;
  const paceLabel =
    yearCompletion.total === 0 || !clientNow
      ? null
      : paceDelta >= 5
        ? "Vượt nhịp thời gian"
        : paceDelta <= -10
          ? "Cần tăng tốc"
          : "Đúng tiến độ";

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-editorial text-3xl font-semibold tracking-tight text-on-surface">
            Kế hoạch Năm {year}
          </h1>
          <p className="mt-1 text-sm text-on-surface-variant">
            Toàn cảnh 12 tháng, tiến độ mục tiêu và xếp hạng tiết kiệm theo thời
            gian thực.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => openAddModal(currentMonth ?? 1)}
            className="inline-flex items-center gap-1.5 rounded border border-outline-variant bg-surface-container px-3.5 py-2 text-sm font-medium text-on-surface transition-colors duration-150 hover:bg-surface-high cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Thêm mục tiêu
          </button>
          <Link
            href="/wallpaper"
            className="inline-flex items-center gap-2 rounded bg-primary px-4 py-2 text-sm font-semibold text-on-primary transition-opacity duration-150 hover:opacity-90"
          >
            <ImageIcon className="h-4 w-4" />
            Xuất Wallpaper
          </Link>
        </div>
      </div>

      {/* Progress Comparison Bar */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-md border border-outline-variant bg-surface-container p-4">
          <div className="flex items-center justify-between gap-2 text-xs text-on-surface-variant">
            <span>Thời gian năm đã trôi qua</span>
            <span className="tabular-metric font-semibold text-on-surface">
              {timeProgress.percent}% · Tuần {timeProgress.isoWeek}/
              {timeProgress.totalWeeks}
            </span>
          </div>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-surface-highest">
            <div
              className="h-full rounded-full bg-primary transition-all duration-150"
              style={{ width: `${timeProgress.percent}%` }}
            />
          </div>
        </div>

        <div className="rounded-md border border-outline-variant bg-surface-container p-4">
          <div className="flex items-center justify-between gap-2 text-xs text-on-surface-variant">
            <span className="inline-flex items-center gap-2">
              <span>Mục tiêu đã hoàn thành</span>
              {paceLabel && (
                <span className="rounded border border-outline-variant bg-surface-low px-1.5 py-0.5 text-[10px] font-medium text-on-surface-variant">
                  {paceLabel}
                </span>
              )}
            </span>
            <span className="tabular-metric font-semibold text-on-surface">
              {yearCompletion.percent}% · {yearCompletion.completed}/
              {yearCompletion.total} mục tiêu
            </span>
          </div>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-surface-highest">
            <div
              className="h-full rounded-full bg-cat-health transition-all duration-150"
              style={{ width: `${yearCompletion.percent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Category Filter + Action Feedback */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCategoryFilter("all")}
            className={`rounded border px-2.5 py-1 text-xs font-medium transition-colors duration-150 cursor-pointer ${
              categoryFilter === "all"
                ? "border-primary bg-surface-high text-on-surface"
                : "border-outline-variant bg-surface-container text-on-surface-variant hover:text-on-surface"
            }`}
          >
            Tất cả
          </button>
          {GOAL_CATEGORIES.map((cat) => {
            const active = categoryFilter === cat.value;
            return (
              <button
                key={cat.value}
                type="button"
                onClick={() => setCategoryFilter(cat.value)}
                className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs font-medium transition-colors duration-150 cursor-pointer ${
                  active
                    ? "border-primary bg-surface-high text-on-surface"
                    : "border-outline-variant bg-surface-container text-on-surface-variant hover:text-on-surface"
                }`}
              >
                <span className={`h-2 w-2 rounded-full ${cat.dotClass}`} />
                {cat.label}
              </button>
            );
          })}
        </div>

        {notice && (
          <div
            role="status"
            className="rounded border border-outline-variant bg-surface-high px-3 py-1 text-xs text-on-surface"
          >
            {notice}
          </div>
        )}
      </div>

      {(goalsError || savingsError) && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-md border border-error/40 bg-error-container px-4 py-2.5 text-xs text-on-error-container"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{goalsError ?? savingsError}</span>
        </div>
      )}

      {/* 12-Month Grid (4 columns x 3 rows on lg) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 12 }, (_, idx) => {
          const month = idx + 1;
          const isCurrentMonth = currentMonth === month;
          const monthGoals = goalsByMonth[month] ?? [];
          const counts = allGoalsByMonthCounts[month] ?? { done: 0, total: 0 };
          const savingLog = savingsByMonth[month];
          const rankMeta = savingLog
            ? RANK_BADGE_META[savingLog.rankSnapshot]
            : null;

          return (
            <section
              key={month}
              aria-label={`Tháng ${month}`}
              className={`flex min-h-[210px] flex-col rounded-md border p-4 transition-colors duration-150 ${
                isCurrentMonth
                  ? "border-primary/70 bg-surface-high"
                  : "border-outline-variant bg-surface-container"
              }`}
            >
              {/* Month Card Header */}
              <div className="flex items-center justify-between gap-2 border-b border-outline-variant/70 pb-2.5">
                <div className="flex min-w-0 items-center gap-1.5">
                  <h2 className="text-sm font-semibold text-on-surface">
                    Tháng {month}
                  </h2>
                  {isCurrentMonth && (
                    <span className="rounded border border-primary/40 bg-surface-container px-1.5 py-0.5 text-[10px] font-semibold text-on-surface">
                      Tháng hiện tại
                    </span>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  {rankMeta && savingLog && (
                    <span
                      title={`Tiết kiệm T${month}: ${formatCompactMoney(savingLog.savedAmount)} · Hạng ${rankMeta.label}`}
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${rankMeta.pillClass}`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${rankMeta.dotClass}`}
                      />
                      {rankMeta.label}
                    </span>
                  )}
                  <span
                    className={`tabular-metric rounded px-1.5 py-0.5 text-[11px] font-medium ${
                      counts.total > 0 && counts.done === counts.total
                        ? "bg-[var(--pastel-green-bg)] text-[var(--pastel-green-fg)]"
                        : "bg-surface-low text-on-surface-variant"
                    }`}
                  >
                    {counts.done}/{counts.total}
                  </span>
                  <button
                    type="button"
                    onClick={() => openAddModal(month)}
                    aria-label={`Thêm mục tiêu Tháng ${month}`}
                    title={`Thêm mục tiêu Tháng ${month}`}
                    className="inline-flex h-6 w-6 items-center justify-center rounded border border-outline-variant bg-surface-low text-on-surface-variant transition-colors duration-150 hover:border-outline hover:text-on-surface cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Goal Items */}
              <div className="mt-3 flex-1 space-y-2">
                {goalsLoading ? (
                  <div className="space-y-2">
                    <div className="h-5 w-4/5 rounded bg-surface-low" />
                    <div className="h-5 w-3/5 rounded bg-surface-low" />
                  </div>
                ) : monthGoals.length === 0 ? (
                  <div className="flex h-full min-h-[112px] flex-col items-center justify-center rounded border border-dashed border-outline-variant/60 px-3 py-4 text-center">
                    <p className="text-xs text-outline">
                      {categoryFilter === "all"
                        ? "Chưa có mục tiêu"
                        : `Không có mục tiêu ${CATEGORY_LABEL[categoryFilter]}`}
                    </p>
                    <button
                      type="button"
                      onClick={() => openAddModal(month)}
                      className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-on-surface-variant hover:text-on-surface cursor-pointer"
                    >
                      <Plus className="h-3 w-3" /> Thêm mục tiêu
                    </button>
                  </div>
                ) : (
                  <ul className="space-y-1.5">
                    {monthGoals.map((goal) => {
                      const isDone = goal.status === "done";
                      const isInProgress = goal.status === "in_progress";
                      const nextMonthLabel =
                        goal.month === 12
                          ? `Dời sang T1/${goal.year + 1}`
                          : `Dời sang Tháng ${goal.month + 1}`;

                      return (
                        <li
                          key={goal.id}
                          className="group flex items-start gap-2 rounded border border-transparent px-1.5 py-1.5 transition-colors duration-150 hover:border-outline-variant/70 hover:bg-surface-low"
                        >
                          <StatusToggleButton
                            status={goal.status}
                            title={goal.title}
                            onClick={() => cycleGoalStatus(goal)}
                          />

                          <div className="min-w-0 flex-1">
                            <div className="flex items-start gap-1.5">
                              <span
                                title={CATEGORY_LABEL[goal.category]}
                                className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${CATEGORY_DOT_CLASS[goal.category]}`}
                              />
                              <p
                                className={`text-xs leading-snug break-words ${
                                  isDone
                                    ? "line-through text-outline"
                                    : "text-on-surface"
                                }`}
                              >
                                {goal.title}
                              </p>
                            </div>

                            {(goal.rolledFromMonth || isInProgress) && (
                              <div className="mt-1 flex flex-wrap items-center gap-1 pl-3">
                                {goal.rolledFromMonth && (
                                  <span className="tabular-metric rounded border border-outline-variant bg-surface-low px-1.5 py-0.25 text-[10px] text-on-surface-variant">
                                    Từ T{goal.rolledFromMonth}
                                  </span>
                                )}
                                {isInProgress && (
                                  <span className="rounded bg-[var(--pastel-blue-bg)] px-1.5 py-0.25 text-[10px] font-medium text-[var(--pastel-blue-fg)]">
                                    Đang chạy
                                  </span>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Row Actions */}
                          <div className="flex shrink-0 items-center gap-0.5 opacity-80 transition-opacity duration-150 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                            <button
                              type="button"
                              onClick={() => openEditModal(goal)}
                              aria-label={`Chỉnh sửa ${goal.title}`}
                              title="Chỉnh sửa"
                              className="rounded p-1 text-on-surface-variant hover:bg-surface-high hover:text-on-surface cursor-pointer"
                            >
                              <Pencil className="h-3 w-3" />
                            </button>
                            {!isDone && (
                              <button
                                type="button"
                                onClick={() => handleRollOver(goal)}
                                aria-label={`${nextMonthLabel}: ${goal.title}`}
                                title={nextMonthLabel}
                                className="rounded p-1 text-on-surface-variant hover:bg-surface-high hover:text-on-surface cursor-pointer"
                              >
                                <CornerDownRight className="h-3 w-3" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDelete(goal)}
                              aria-label={`Xóa ${goal.title}`}
                              title="Xóa mục tiêu"
                              className="rounded p-1 text-on-surface-variant hover:bg-error-container hover:text-on-error-container cursor-pointer"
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
            </section>
          );
        })}
      </div>

      {/* Add / Edit Goal Modal */}
      {modalState.open && (
        <GoalModal
          key={
            modalState.editingGoal
              ? `edit-${modalState.editingGoal.id}`
              : `add-${modalState.defaultMonth}`
          }
          year={year}
          defaultMonth={modalState.defaultMonth}
          editingGoal={modalState.editingGoal}
          onClose={closeModal}
          onSubmit={handleModalSubmit}
          onDelete={async (goalId) => {
            await deleteGoal(goalId);
            showNotice("Đã xóa mục tiêu.");
          }}
        />
      )}
    </div>
  );
}
