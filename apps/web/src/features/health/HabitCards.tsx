"use client";

import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Circle,
  Dumbbell,
  Minus,
  Plus,
  Snowflake,
  Sparkles,
  Utensils,
} from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { EATING_OUT_WEEKLY_LIMIT, GYM_WEEKLY_TARGET } from "@/lib/domain";
import type { WeeklyHealthLog } from "@/types/domain";

interface HabitCardsProps {
  log: WeeklyHealthLog;
  gymStreak: number;
  cleanEatingStreak: number;
  isCurrentWeek: boolean;
  onSetGymCount: (nextCount: number) => void;
  onAdjustGym: (delta: number) => void;
  onAdjustEatingOut: (delta: number) => void;
  onToggleCheckedIn: () => void;
}

const GYM_SLOTS = [1, 2, 3] as const;

export function HabitCards({
  log,
  gymStreak,
  cleanEatingStreak,
  isCurrentWeek,
  onSetGymCount,
  onAdjustGym,
  onAdjustEatingOut,
  onToggleCheckedIn,
}: HabitCardsProps) {
  const { t } = useLocale();
  const { gymCount, eatingOutCount, isFrozen, hasCheckedIn } = log;

  const gymMet = gymCount >= GYM_WEEKLY_TARGET;
  const gymExceeded = gymCount > GYM_WEEKLY_TARGET;
  const eatingOutBusted = !isFrozen && eatingOutCount > EATING_OUT_WEEKLY_LIMIT;
  const eatingOutAtLimit =
    !isFrozen && eatingOutCount === EATING_OUT_WEEKLY_LIMIT;

  const handleSlotClick = (slotNumber: number) => {
    if (gymCount === slotNumber) {
      onSetGymCount(slotNumber - 1);
    } else {
      onSetGymCount(slotNumber);
    }
  };

  return (
    <section
      aria-label={t("health.habitsAria")}
      className="grid grid-cols-1 gap-4 lg:grid-cols-2"
    >
      {/* Card 1: Gym */}
      <article
        className={`flex flex-col justify-between rounded-md border p-5 transition-colors duration-150 ${
          isFrozen
            ? "border-[var(--pastel-blue-fg)]/35 bg-surface-container"
            : gymMet
              ? "border-cat-health/50 bg-surface-container"
              : "border-outline-variant bg-surface-container"
        }`}
      >
        <div>
          {/* Top header + derived streak badge */}
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-outline-variant bg-surface-low text-on-surface">
                <Dumbbell className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-on-surface">
                  {t("health.gymTitle")}
                </h2>
                <p className="text-xs text-on-surface-variant">
                  {t("health.gymTarget", { target: GYM_WEEKLY_TARGET })}
                </p>
              </div>
            </div>

            <span
              className={`tabular-metric inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
                gymStreak > 0
                  ? "border-cat-health/40 bg-[var(--pastel-green-bg)] text-[var(--pastel-green-fg)]"
                  : "border-outline-variant bg-surface-low text-on-surface-variant"
              }`}
            >
              <span aria-hidden="true">🔥</span>
              {t("health.streakWeeks", { count: gymStreak })}
            </span>
          </div>

          {/* Count + status / celebration pill */}
          <div className="mt-5 flex flex-wrap items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-1.5">
              <span className="tabular-metric text-3xl font-semibold text-on-surface">
                {gymCount}
              </span>
              <span className="tabular-metric text-base text-on-surface-variant">
                {t("health.gymUnit", { target: GYM_WEEKLY_TARGET })}
              </span>
            </div>

            {isFrozen ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--pastel-blue-fg)]/30 bg-[var(--pastel-blue-bg)] px-2.5 py-0.5 text-xs font-medium text-[var(--pastel-blue-fg)]">
                <Snowflake className="h-3 w-3" />
                {t("health.weekFrozen")}
              </span>
            ) : gymExceeded ? (
              <span className="tabular-metric inline-flex items-center gap-1 rounded-full border border-cat-health/50 bg-[var(--pastel-green-bg)] px-2.5 py-0.5 text-xs font-semibold text-[var(--pastel-green-fg)]">
                <Sparkles className="h-3 w-3" />
                {t("health.gymExceeded", {
                  extra: gymCount - GYM_WEEKLY_TARGET,
                })}
              </span>
            ) : gymMet ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-cat-health/40 bg-[var(--pastel-green-bg)] px-2.5 py-0.5 text-xs font-medium text-[var(--pastel-green-fg)]">
                <Check className="h-3 w-3" />
                {t("health.gymMet")}
              </span>
            ) : (
              <span className="tabular-metric rounded-full border border-outline-variant bg-surface-low px-2.5 py-0.5 text-xs text-on-surface-variant">
                {t("health.gymRemaining", {
                  count: GYM_WEEKLY_TARGET - gymCount,
                })}
              </span>
            )}
          </div>

          {/* 3 large tactile circles */}
          <div className="mt-5 grid grid-cols-3 gap-3">
            {GYM_SLOTS.map((slot) => {
              const completed = gymCount >= slot;
              return (
                <button
                  key={slot}
                  type="button"
                  onClick={() => handleSlotClick(slot)}
                  aria-pressed={completed}
                  aria-label={t("health.sessionAria", {
                    slot,
                    status: completed
                      ? t("health.completed")
                      : t("health.notCompleted"),
                  })}
                  className={`group flex flex-col items-center justify-center gap-2 rounded-md border px-3 py-4 transition-colors duration-150 cursor-pointer ${
                    completed
                      ? "border-cat-health/60 bg-[var(--pastel-green-bg)]/70 text-[var(--pastel-green-fg)]"
                      : "border-outline-variant bg-surface-low text-on-surface-variant hover:border-outline hover:bg-surface-high"
                  }`}
                >
                  <span
                    className={`flex h-12 w-12 items-center justify-center rounded-full border transition-colors duration-150 ${
                      completed
                        ? "border-cat-health bg-[var(--pastel-green-bg)] text-[var(--pastel-green-fg)]"
                        : "border-outline-variant bg-surface-container text-on-surface-variant group-hover:border-outline"
                    }`}
                  >
                    {completed ? (
                      <Check className="h-5 w-5 stroke-[2.5]" />
                    ) : (
                      <span className="tabular-metric text-sm font-semibold">
                        {slot}
                      </span>
                    )}
                  </span>
                  <span className="text-xs font-semibold">
                    {t("health.sessionSlot", { slot })}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Extra bonus sessions banner when > 3 */}
          {gymExceeded && (
            <div className="mt-3 flex items-center justify-between rounded border border-cat-health/35 bg-[var(--pastel-green-bg)]/45 px-3 py-2 text-xs text-[var(--pastel-green-fg)]">
              <span className="font-medium">
                {t("health.gymBonusMsg", {
                  count: gymCount,
                  target: GYM_WEEKLY_TARGET,
                })}
              </span>
              <span className="tabular-metric font-semibold">
                +{gymCount - GYM_WEEKLY_TARGET} bonus
              </span>
            </div>
          )}
        </div>

        {/* Bottom stepper controls (-1 / +1) */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant pt-4">
          <p className="text-xs text-on-surface-variant">
            {t("health.gymHint")}
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onAdjustGym(-1)}
              disabled={gymCount <= 0}
              aria-label={t("health.gymDecAria")}
              className="tabular-metric inline-flex h-9 items-center gap-1 rounded border border-outline-variant bg-surface-low px-3 text-xs font-semibold text-on-surface transition-colors duration-150 hover:bg-surface-high disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            >
              <Minus className="h-3.5 w-3.5" />1
            </button>
            <button
              type="button"
              onClick={() => onAdjustGym(1)}
              disabled={gymCount >= 50}
              aria-label={t("health.gymIncAria")}
              className="tabular-metric inline-flex h-9 items-center gap-1 rounded border border-primary bg-primary px-3 text-xs font-semibold text-on-primary transition-opacity duration-150 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              {t("health.gymIncBtn")}
            </button>
          </div>
        </div>
      </article>

      {/* Card 2: Eating Out */}
      <article
        className={`flex flex-col justify-between rounded-md border p-5 transition-colors duration-150 ${
          eatingOutBusted
            ? "border-[var(--pastel-coral-fg)]/70 bg-surface-container"
            : isFrozen
              ? "border-[var(--pastel-blue-fg)]/35 bg-surface-container"
              : hasCheckedIn
                ? "border-cat-health/40 bg-surface-container"
                : "border-outline-variant bg-surface-container"
        }`}
      >
        <div>
          {/* Top header + independent Clean Eating Streak badge */}
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded border ${
                  eatingOutBusted
                    ? "border-[var(--pastel-coral-fg)]/50 bg-[var(--pastel-coral-bg)] text-[var(--pastel-coral-fg)]"
                    : "border-outline-variant bg-surface-low text-on-surface"
                }`}
              >
                <Utensils className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-on-surface">
                  {t("health.eatingOutTitle")}
                </h2>
                <p className="text-xs text-on-surface-variant">
                  {t("health.eatingOutTarget", {
                    limit: EATING_OUT_WEEKLY_LIMIT,
                  })}
                </p>
              </div>
            </div>

            <span
              className={`tabular-metric inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
                eatingOutBusted
                  ? "border-[var(--pastel-coral-fg)]/40 bg-[var(--pastel-coral-bg)] text-[var(--pastel-coral-fg)]"
                  : cleanEatingStreak > 0
                    ? "border-cat-health/40 bg-[var(--pastel-green-bg)] text-[var(--pastel-green-fg)]"
                    : "border-outline-variant bg-surface-low text-on-surface-variant"
              }`}
            >
              <span aria-hidden="true">🥗</span>
              {t("health.streakWeeks", { count: cleanEatingStreak })}
            </span>
          </div>

          {/* Quota readout + status pill */}
          <div className="mt-5 flex flex-wrap items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-1.5">
              <span
                className={`tabular-metric text-3xl font-semibold ${
                  eatingOutBusted
                    ? "text-[var(--pastel-coral-fg)]"
                    : "text-on-surface"
                }`}
              >
                {eatingOutCount}
              </span>
              <span className="tabular-metric text-base text-on-surface-variant">
                {t("health.eatingOutUnit", { limit: EATING_OUT_WEEKLY_LIMIT })}
              </span>
            </div>

            {isFrozen ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--pastel-blue-fg)]/30 bg-[var(--pastel-blue-bg)] px-2.5 py-0.5 text-xs font-medium text-[var(--pastel-blue-fg)]">
                <Snowflake className="h-3 w-3" />
                {t("health.weekFrozen")}
              </span>
            ) : eatingOutBusted ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--pastel-coral-fg)]/50 bg-[var(--pastel-coral-bg)] px-2.5 py-0.5 text-xs font-semibold text-[var(--pastel-coral-fg)]">
                <AlertTriangle className="h-3 w-3" />
                {t("health.eatingOutOver", {
                  count: eatingOutCount,
                  limit: EATING_OUT_WEEKLY_LIMIT,
                })}
              </span>
            ) : eatingOutAtLimit ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-cat-saving/40 bg-[var(--pastel-amber-bg)] px-2.5 py-0.5 text-xs font-medium text-[var(--pastel-amber-fg)]">
                {t("health.eatingOutAtLimit")}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full border border-cat-health/40 bg-[var(--pastel-green-bg)] px-2.5 py-0.5 text-xs font-medium text-[var(--pastel-green-fg)]">
                {t("health.eatingOutSafe")}
              </span>
            )}
          </div>

          {/* Quota visual bar */}
          <div className="mt-4 rounded-md border border-outline-variant bg-surface-low p-3.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-on-surface-variant">
                {t("health.quotaStatus")}
              </span>
              <span className="tabular-metric font-semibold text-on-surface">
                {eatingOutCount}/{EATING_OUT_WEEKLY_LIMIT}
              </span>
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <div
                className={`h-2 rounded-full transition-colors duration-150 ${
                  eatingOutCount >= 1
                    ? eatingOutBusted
                      ? "bg-[var(--pastel-coral-fg)]"
                      : "bg-cat-saving"
                    : "bg-surface-highest"
                }`}
              />
              <div
                className={`h-2 rounded-full transition-colors duration-150 ${
                  eatingOutCount >= 2
                    ? "bg-[var(--pastel-coral-fg)]"
                    : "bg-surface-highest"
                }`}
              />
            </div>
            <div className="mt-1.5 flex justify-between text-[11px] text-on-surface-variant">
              <span>{t("health.quotaGood")}</span>
              <span>{t("health.quotaBad")}</span>
            </div>
          </div>

          {/* Coral warning banner when >= 2 and not frozen */}
          {eatingOutBusted && (
            <div
              role="alert"
              className="mt-3 flex items-start gap-2 rounded border border-[var(--pastel-coral-fg)]/50 bg-[var(--pastel-coral-bg)] px-3 py-2.5 text-xs text-[var(--pastel-coral-fg)]"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <p className="font-medium leading-relaxed">
                {t("health.eatingOutBustedMsg")}
              </p>
            </div>
          )}

          {/* Weekly check-in confirmation toggle */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded border border-outline-variant bg-surface-low px-3 py-2.5">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-on-surface">
                {t("health.checkInTitle")}
              </p>
              <p className="text-[11px] text-on-surface-variant">
                {isCurrentWeek
                  ? t("health.checkInDescCurrent")
                  : t("health.checkInDescPast")}
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleCheckedIn}
              aria-pressed={hasCheckedIn}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded border px-2.5 py-1.5 text-xs font-semibold transition-colors duration-150 cursor-pointer ${
                hasCheckedIn
                  ? "border-cat-health/50 bg-[var(--pastel-green-bg)] text-[var(--pastel-green-fg)]"
                  : "border-outline-variant bg-surface-container text-on-surface hover:bg-surface-high"
              }`}
            >
              {hasCheckedIn ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {t("health.confirmed")}
                </>
              ) : (
                <>
                  <Circle className="h-3.5 w-3.5" />
                  {t("health.checkInTitle")}
                </>
              )}
            </button>
          </div>
        </div>

        {/* Bottom stepper controls (-1 / +1) */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant pt-4">
          <p className="text-xs text-on-surface-variant">
            {t("health.eatingOutHint")}
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onAdjustEatingOut(-1)}
              disabled={eatingOutCount <= 0}
              aria-label={t("health.eatingOutDecAria")}
              className="tabular-metric inline-flex h-9 items-center gap-1 rounded border border-outline-variant bg-surface-low px-3 text-xs font-semibold text-on-surface transition-colors duration-150 hover:bg-surface-high disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            >
              <Minus className="h-3.5 w-3.5" />1
            </button>
            <button
              type="button"
              onClick={() => onAdjustEatingOut(1)}
              disabled={eatingOutCount >= 100}
              aria-label={t("health.eatingOutIncAria")}
              className={`tabular-metric inline-flex h-9 items-center gap-1 rounded border px-3 text-xs font-semibold transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer ${
                eatingOutCount >= EATING_OUT_WEEKLY_LIMIT
                  ? "border-[var(--pastel-coral-fg)]/60 bg-[var(--pastel-coral-bg)] text-[var(--pastel-coral-fg)] hover:opacity-90"
                  : "border-primary bg-primary text-on-primary hover:opacity-90"
              }`}
            >
              <Plus className="h-3.5 w-3.5" />
              {t("health.eatingOutIncBtn")}
            </button>
          </div>
        </div>
      </article>
    </section>
  );
}
