"use client";

import { useMemo, useState } from "react";
import {
  Calendar,
  CalendarSync,
  Check,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Info,
  Plus,
  Square,
  X,
} from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { getWeekdayShortLabels } from "@/i18n";
import {
  getIsoWeekDates,
  getIsoWeekInfo,
  getPreviousIsoWeekKey,
  parseIsoWeekKey,
} from "@/lib/domain";
import type {
  GoogleCalendarSettings,
  PastelColor,
  StudyCard,
  StudyFolder,
  StudySession,
} from "@/types/domain";
import {
  formatDateToYmd,
  formatYmdToDdMm,
  getNextIsoWeekKey,
  PASTEL_STYLES,
} from "./constants";
import {
  isGoogleCalendarConfigured,
  syncWeekSessionsToGoogleCalendar,
} from "./googleCalendarSync";

interface WeeklyCalendarModalProps {
  cards: StudyCard[];
  foldersById: Map<string, StudyFolder>;
  sessions: StudySession[];
  initialWeekKey: string;
  initialFocusCardId?: string | null;
  clientNow: Date | null;
  googleCalendarSettings?: GoogleCalendarSettings;
  onToggleSession: (
    card: StudyCard,
    folderColor: PastelColor,
    weekKey: string,
    date: string
  ) => Promise<void>;
  onRemoveSession: (sessionId: string) => Promise<void>;
  onToggleSessionCompleted: (session: StudySession) => Promise<void>;
  onSaveGoogleEventIds: (
    eventIdsBySessionId: Record<string, string>
  ) => Promise<void>;
  onClose: () => void;
}

const MAX_WEEK_FOCUS_CARDS = 4;

export function WeeklyCalendarModal({
  cards,
  foldersById,
  sessions,
  initialWeekKey,
  initialFocusCardId,
  clientNow,
  googleCalendarSettings,
  onToggleSession,
  onRemoveSession,
  onToggleSessionCompleted,
  onSaveGoogleEventIds,
  onClose,
}: WeeklyCalendarModalProps) {
  const { locale, t } = useLocale();
  const weekdayLabels = getWeekdayShortLabels(locale);

  const [selectedWeekKey, setSelectedWeekKey] = useState(initialWeekKey);
  const [manualFocusIdsByWeek, setManualFocusIdsByWeek] = useState<
    Record<string, string[]>
  >(() =>
    initialFocusCardId ? { [initialWeekKey]: [initialFocusCardId] } : {}
  );
  const [activeCardId, setActiveCardId] = useState<string | null>(
    initialFocusCardId ?? null
  );
  const [showCardPicker, setShowCardPicker] = useState(false);
  const [syncState, setSyncState] = useState<{
    status: "idle" | "syncing" | "success" | "info" | "error";
    message: string | null;
  }>({ status: "idle", message: null });

  const currentIsoWeekKey = useMemo(
    () => (clientNow ? getIsoWeekInfo(clientNow).weekKey : initialWeekKey),
    [clientNow, initialWeekKey]
  );
  const todayYmd = useMemo(
    () => (clientNow ? formatDateToYmd(clientNow) : ""),
    [clientNow]
  );

  const weekDates = useMemo(
    () => getIsoWeekDates(selectedWeekKey),
    [selectedWeekKey]
  );
  const parsedWeek = useMemo(
    () => parseIsoWeekKey(selectedWeekKey),
    [selectedWeekKey]
  );

  const weekSessions = useMemo(
    () => sessions.filter((s) => s.weekKey === selectedWeekKey),
    [sessions, selectedWeekKey]
  );

  // Compute focused cards (up to 4) combining scheduled cards, manual picks, and week-targeted cards
  const focusedCardIds = useMemo(() => {
    const manual = manualFocusIdsByWeek[selectedWeekKey];
    const ids: string[] = [];
    const pushIfValid = (id: string) => {
      if (
        ids.length < MAX_WEEK_FOCUS_CARDS &&
        !ids.includes(id) &&
        cards.some((c) => c.id === id)
      ) {
        ids.push(id);
      }
    };

    if (manual) {
      manual.forEach(pushIfValid);
    }
    weekSessions.forEach((s) => pushIfValid(s.cardId));
    if (!manual) {
      cards
        .filter((c) => c.targetWeekKey === selectedWeekKey)
        .forEach((c) => pushIfValid(c.id));
      cards
        .filter((c) => c.column === "learning")
        .forEach((c) => pushIfValid(c.id));
    }
    return ids;
  }, [manualFocusIdsByWeek, selectedWeekKey, weekSessions, cards]);

  const focusedCards = useMemo(
    () =>
      focusedCardIds
        .map((id) => cards.find((c) => c.id === id))
        .filter((c): c is StudyCard => Boolean(c)),
    [focusedCardIds, cards]
  );

  const resolvedActiveCardId =
    activeCardId && focusedCardIds.includes(activeCardId)
      ? activeCardId
      : focusedCardIds[0] ?? null;
  const activeCard =
    cards.find((c) => c.id === resolvedActiveCardId) ?? null;

  const pickerCandidates = useMemo(() => {
    const priority: Record<StudyCard["column"], number> = {
      learning: 0,
      reviewing: 1,
      planned: 2,
      mastered: 3,
    };
    return [...cards].sort((a, b) => priority[a.column] - priority[b.column]);
  }, [cards]);

  const handleToggleFocusCard = (cardId: string) => {
    const current = [...focusedCardIds];
    if (current.includes(cardId)) {
      const next = current.filter((id) => id !== cardId);
      setManualFocusIdsByWeek((prev) => ({ ...prev, [selectedWeekKey]: next }));
      if (activeCardId === cardId) {
        setActiveCardId(next[0] ?? null);
      }
      return;
    }
    if (current.length >= MAX_WEEK_FOCUS_CARDS) return;
    const next = [...current, cardId];
    setManualFocusIdsByWeek((prev) => ({ ...prev, [selectedWeekKey]: next }));
    setActiveCardId(cardId);
  };

  const handleDayClick = async (dateYmd: string) => {
    if (!activeCard) return;
    const folderColor: PastelColor =
      foldersById.get(activeCard.folderId)?.color ?? "blue";
    await onToggleSession(activeCard, folderColor, selectedWeekKey, dateYmd);
  };

  const handleGoogleCalendarSync = async () => {
    const calendarName =
      googleCalendarSettings?.calendarName ?? "Yearly Study Plan";

    if (!isGoogleCalendarConfigured()) {
      setSyncState({
        status: "info",
        message: t("weeklyCal.syncNotConfiguredMsg", {
          count: weekSessions.length,
          calendarName,
        }),
      });
      return;
    }

    if (weekSessions.length === 0) {
      setSyncState({
        status: "info",
        message: t("weeklyCal.syncEmptyMsg"),
      });
      return;
    }

    setSyncState({
      status: "syncing",
      message: t("weeklyCal.syncConnecting"),
    });

    try {
      const result = await syncWeekSessionsToGoogleCalendar(
        weekSessions,
        calendarName
      );
      await onSaveGoogleEventIds(result.eventIdsBySessionId);
      setSyncState({
        status: "success",
        message: t("weeklyCal.syncSuccess", {
          count: result.syncedCount,
          calendarName: result.calendarName,
        }),
      });
    } catch (err) {
      setSyncState({
        status: "error",
        message:
          err instanceof Error ? err.message : t("weeklyCal.syncError"),
      });
    }
  };

  const rangeLabel =
    weekDates.length === 7
      ? `${formatYmdToDdMm(weekDates[0])}–${formatYmdToDdMm(weekDates[6])}`
      : "";
  const completedCount = weekSessions.filter((s) => s.isCompleted).length;
  const gcalConfigured = isGoogleCalendarConfigured();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="weekly-calendar-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col rounded-md border border-outline-variant bg-surface-container">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Calendar className="h-5 w-5 text-on-surface" />
            <div>
              <h2
                id="weekly-calendar-title"
                className="font-editorial text-xl font-semibold text-on-surface"
              >
                {t("weeklyCal.title")}
              </h2>
              <p className="text-xs text-on-surface-variant">
                {t("weeklyCal.subtitle")}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleGoogleCalendarSync}
              disabled={syncState.status === "syncing"}
              title={
                gcalConfigured
                  ? t("weeklyCal.syncTitleConfigured")
                  : t("weeklyCal.syncTitleUnconfigured")
              }
              className="inline-flex items-center gap-1.5 rounded border border-outline-variant bg-surface-low px-3 py-1.5 text-xs font-semibold text-on-surface transition-colors duration-120 hover:bg-surface-high disabled:opacity-50 cursor-pointer"
            >
              <CalendarSync className="h-3.5 w-3.5" />
              {syncState.status === "syncing"
                ? t("weeklyCal.syncing")
                : t("weeklyCal.syncGcal")}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t("common.close")}
              className="rounded p-1.5 text-on-surface-variant hover:bg-surface-high hover:text-on-surface cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {/* Sync status banner */}
          {syncState.message && (
            <div
              className="flex items-start justify-between gap-2 rounded border border-outline-variant px-3 py-2 text-xs"
              style={
                syncState.status === "success"
                  ? PASTEL_STYLES.green.badgeStyle
                  : syncState.status === "error"
                  ? PASTEL_STYLES.coral.badgeStyle
                  : PASTEL_STYLES.blue.badgeStyle
              }
            >
              <div className="flex items-start gap-2">
                <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                <span>{syncState.message}</span>
              </div>
              <button
                type="button"
                onClick={() => setSyncState({ status: "idle", message: null })}
                aria-label={t("weeklyCal.closeNotice")}
                className="shrink-0 opacity-75 hover:opacity-100 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* ISO Week Selector */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-outline-variant bg-surface-low px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setSelectedWeekKey((wk) => getPreviousIsoWeekKey(wk))
                }
                className="inline-flex items-center gap-1 rounded border border-outline-variant bg-surface-container px-2.5 py-1 text-xs font-medium text-on-surface hover:bg-surface-high cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                {t("weeklyCal.prevWeek")}
              </button>

              <div className="px-2 text-center">
                <span className="tabular-metric text-sm font-semibold text-on-surface">
                  {t("common.weekWithNumber", {
                    week: parsedWeek?.isoWeek ?? "—",
                  })}{" "}
                  ({rangeLabel})
                </span>
                <span className="tabular-metric ml-2 text-xs text-outline">
                  {selectedWeekKey}
                </span>
              </div>

              <button
                type="button"
                onClick={() =>
                  setSelectedWeekKey((wk) => getNextIsoWeekKey(wk))
                }
                className="inline-flex items-center gap-1 rounded border border-outline-variant bg-surface-container px-2.5 py-1 text-xs font-medium text-on-surface hover:bg-surface-high cursor-pointer"
              >
                {t("weeklyCal.nextWeek")}
                <ChevronRight className="h-3.5 w-3.5" />
              </button>

              {selectedWeekKey !== currentIsoWeekKey && (
                <button
                  type="button"
                  onClick={() => setSelectedWeekKey(currentIsoWeekKey)}
                  className="rounded border border-outline-variant px-2 py-1 text-xs text-on-surface-variant hover:bg-surface-container hover:text-on-surface cursor-pointer"
                >
                  {t("weeklyCal.thisWeek")}
                </button>
              )}
            </div>

            <span className="tabular-metric text-xs text-on-surface-variant">
              {t("weeklyCal.completedSessions", {
                done: completedCount,
                total: weekSessions.length,
              })}
            </span>
          </div>

          {/* Top section: Focused 3-4 cards picker */}
          <div className="rounded border border-outline-variant bg-surface-low p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-on-surface">
                  {t("weeklyCal.focusCardsTitle")}
                </h3>
                <span className="tabular-metric rounded bg-surface-container px-2 py-0.5 text-[11px] font-semibold text-on-surface-variant">
                  {t("weeklyCal.selectedCount", {
                    count: focusedCards.length,
                    max: MAX_WEEK_FOCUS_CARDS,
                  })}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setShowCardPicker((v) => !v)}
                className="inline-flex items-center gap-1 rounded border border-outline-variant bg-surface-container px-2.5 py-1 text-xs font-semibold text-on-surface hover:bg-surface-high cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                {showCardPicker
                  ? t("weeklyCal.hidePicker")
                  : t("weeklyCal.showPicker")}
              </button>
            </div>

            {/* Active focus cards bar */}
            <div className="mt-3 flex flex-wrap gap-2">
              {focusedCards.length === 0 ? (
                <p className="text-xs text-outline">
                  {t("weeklyCal.emptyFocus")}
                </p>
              ) : (
                focusedCards.map((card) => {
                  const folder = foldersById.get(card.folderId);
                  const pastel = PASTEL_STYLES[folder?.color ?? "blue"];
                  const isActive = activeCard?.id === card.id;
                  const countInWeek = weekSessions.filter(
                    (s) => s.cardId === card.id
                  ).length;
                  return (
                    <div
                      key={card.id}
                      className={`inline-flex items-center gap-2 rounded border px-2.5 py-1.5 text-xs transition-colors duration-120 ${
                        isActive
                          ? "border-primary bg-surface-high text-on-surface"
                          : "border-outline-variant bg-surface-container text-on-surface-variant hover:border-outline"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setActiveCardId(card.id)}
                        className="flex items-center gap-1.5 cursor-pointer"
                      >
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: pastel.dotHex }}
                        />
                        <span className="max-w-[200px] truncate font-medium">
                          {card.title}
                        </span>
                        <span className="tabular-metric text-[11px] text-outline">
                          ({countInWeek}d)
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleFocusCard(card.id)}
                        title={t("weeklyCal.removeFromFocus")}
                        aria-label={t("weeklyCal.removeCardAria", {
                          title: card.title,
                        })}
                        className="rounded p-0.5 text-outline hover:text-on-surface cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            {/* Expandable Kanban Card Picker */}
            {showCardPicker && (
              <div className="mt-3 border-t border-outline-variant pt-3">
                <p className="mb-2 text-[11px] text-on-surface-variant">
                  {t("weeklyCal.pickerHint", {
                    max: MAX_WEEK_FOCUS_CARDS,
                    weekKey: selectedWeekKey,
                  })}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-40 overflow-y-auto pr-1">
                  {pickerCandidates.map((card) => {
                    const selected = focusedCardIds.includes(card.id);
                    const disabled =
                      !selected &&
                      focusedCardIds.length >= MAX_WEEK_FOCUS_CARDS;
                    const folder = foldersById.get(card.folderId);
                    const pastel = PASTEL_STYLES[folder?.color ?? "blue"];

                    return (
                      <button
                        key={card.id}
                        type="button"
                        disabled={disabled}
                        onClick={() => handleToggleFocusCard(card.id)}
                        className={`flex items-center justify-between gap-2 rounded border px-2.5 py-1.5 text-left text-xs transition-colors duration-120 cursor-pointer disabled:opacity-40 ${
                          selected
                            ? "border-primary bg-surface-high text-on-surface"
                            : "border-outline-variant bg-surface-container text-on-surface-variant hover:border-outline"
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-1.5">
                          <span
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: pastel.dotHex }}
                          />
                          <span className="truncate">{card.title}</span>
                        </span>
                        {selected && <Check className="h-3.5 w-3.5 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Bottom section: 7-column All-day Calendar Week (Mon -> Sun) */}
          <div>
            {activeCard && (
              <p className="mb-2 text-xs text-on-surface-variant">
                {t("weeklyCal.activeCardHintPrefix")}
                <strong className="text-on-surface">{activeCard.title}</strong>
                {t("weeklyCal.activeCardHintSuffix")}
              </p>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
              {weekDates.map((dateYmd, idx) => {
                const daySessions = weekSessions.filter(
                  (s) => s.date === dateYmd
                );
                const isToday = dateYmd === todayYmd;
                const activeCardScheduled = activeCard
                  ? daySessions.some((s) => s.cardId === activeCard.id)
                  : false;

                return (
                  <div
                    key={dateYmd}
                    className={`flex min-h-[210px] flex-col rounded border transition-colors duration-120 ${
                      isToday
                        ? "border-primary bg-surface-high/60"
                        : "border-outline-variant bg-surface-low"
                    }`}
                  >
                    {/* Day header */}
                    <div className="flex items-center justify-between border-b border-outline-variant px-2.5 py-2">
                      <span className="text-xs font-semibold text-on-surface">
                        {weekdayLabels[idx]}
                      </span>
                      <span
                        className={`tabular-metric text-[11px] ${
                          isToday
                            ? "font-semibold text-on-surface"
                            : "text-outline"
                        }`}
                      >
                        {formatYmdToDdMm(dateYmd)}
                      </span>
                    </div>

                    {/* Assigned All-day Sessions */}
                    <div className="flex-1 space-y-1.5 p-2">
                      {daySessions.map((session) => {
                        const pastel =
                          PASTEL_STYLES[session.folderColorSnapshot ?? "blue"];
                        return (
                          <div
                            key={session.id}
                            className="flex items-start gap-1.5 rounded border border-outline-variant/80 bg-surface-container p-1.5 text-[11px]"
                            style={{
                              borderLeftWidth: "3px",
                              borderLeftColor: pastel.dotHex,
                            }}
                          >
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                void onToggleSessionCompleted(session);
                              }}
                              aria-label={
                                session.isCompleted
                                  ? t("weeklyCal.markUndone")
                                  : t("weeklyCal.markDone")
                              }
                              className="mt-0.5 shrink-0 text-on-surface-variant hover:text-on-surface cursor-pointer"
                            >
                              {session.isCompleted ? (
                                <CheckSquare className="h-3.5 w-3.5 text-on-surface" />
                              ) : (
                                <Square className="h-3.5 w-3.5 text-outline" />
                              )}
                            </button>
                            <span
                              className={`min-w-0 flex-1 leading-snug break-words ${
                                session.isCompleted
                                  ? "line-through text-outline"
                                  : "text-on-surface"
                              }`}
                            >
                              {session.cardTitleSnapshot}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                void onRemoveSession(session.id);
                              }}
                              aria-label={t("weeklyCal.removeFromDay")}
                              className="shrink-0 text-outline hover:text-on-surface cursor-pointer"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    {/* Toggle active card on this day */}
                    <div className="border-t border-outline-variant/60 p-1.5">
                      <button
                        type="button"
                        disabled={!activeCard}
                        onClick={() => handleDayClick(dateYmd)}
                        className={`w-full rounded px-2 py-1 text-[11px] font-medium transition-colors duration-120 cursor-pointer disabled:opacity-35 ${
                          activeCardScheduled
                            ? "bg-surface-high text-on-surface hover:bg-surface-highest"
                            : "bg-surface-container text-on-surface-variant hover:bg-surface-high hover:text-on-surface"
                        }`}
                      >
                        {activeCardScheduled
                          ? t("weeklyCal.assigned")
                          : t("weeklyCal.assign")}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
