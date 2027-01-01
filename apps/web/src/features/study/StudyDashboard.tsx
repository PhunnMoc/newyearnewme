"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarDays, FolderPlus, Plus, X } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { useClientNow, useYear } from "@/contexts/YearContext";
import { getIsoWeekInfo } from "@/lib/domain";
import type {
  KanbanColumn,
  StudyCard,
  StudyFolder,
  StudyInboxItem,
} from "@/types/domain";
import { ConfirmOutputModal } from "./ConfirmOutputModal";
import { formatHoursFromMinutes, PASTEL_STYLES } from "./constants";
import { ConvertInboxModal } from "./ConvertInboxModal";
import { FolderManagerModal } from "./FolderManagerModal";
import { KanbanBoard } from "./KanbanBoard";
import { StudyCardModal } from "./StudyCardModal";
import { SupportPanels } from "./SupportPanels";
import {
  useStudyData,
  type MasterOutputPayload,
  type StudyCardInput,
} from "./useStudyData";
import { WeeklyCalendarModal } from "./WeeklyCalendarModal";

export function StudyDashboard() {
  const { year } = useYear();
  const { t } = useLocale();
  const clientNow = useClientNow();
  const {
    folders,
    cards,
    inbox,
    sessions,
    yearGoals,
    wipLimit,
    googleCalendarSettings,
    loading,
    createFolder,
    updateFolder,
    deleteFolder,
    addInboxItem,
    dismissInboxItem,
    convertInboxToCard,
    createCard,
    updateCard,
    moveCardToColumn,
    completeReview,
    deleteCard,
    toggleSession,
    removeSession,
    toggleSessionCompleted,
    saveSessionGoogleEventIds,
  } = useStudyData();

  const [selectedFolderId, setSelectedFolderId] = useState<string>("all");
  const [actionError, setActionError] = useState<string | null>(null);

  const [cardModalState, setCardModalState] = useState<{
    open: boolean;
    card: StudyCard | null;
    initialColumn: KanbanColumn;
  }>({ open: false, card: null, initialColumn: "planned" });
  const [pendingMasterCard, setPendingMasterCard] = useState<StudyCard | null>(
    null
  );
  const [convertingInboxItem, setConvertingInboxItem] =
    useState<StudyInboxItem | null>(null);
  const [folderModalOpen, setFolderModalOpen] = useState(false);
  const [weeklyModalState, setWeeklyModalState] = useState<{
    open: boolean;
    focusCardId: string | null;
  }>({ open: false, focusCardId: null });

  const currentWeekKey = useMemo(() => {
    if (!clientNow) return `${year}-W01`;
    return getIsoWeekInfo(clientNow).weekKey;
  }, [clientNow, year]);

  const foldersById = useMemo(() => {
    const map = new Map<string, StudyFolder>();
    for (const folder of folders) {
      map.set(folder.id, folder);
    }
    return map;
  }, [folders]);

  const activeFolderFilter =
    selectedFolderId === "all" || foldersById.has(selectedFolderId)
      ? selectedFolderId
      : "all";

  const visibleCards = useMemo(() => {
    if (activeFolderFilter === "all") return cards;
    return cards.filter((c) => c.folderId === activeFolderFilter);
  }, [cards, activeFolderFilter]);

  const cardCountByFolder = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of cards) {
      map.set(c.folderId, (map.get(c.folderId) ?? 0) + 1);
    }
    return map;
  }, [cards]);

  const metrics = useMemo(() => {
    const total = visibleCards.length;
    const masteredCards = visibleCards.filter((c) => c.column === "mastered");
    const masteredCount = masteredCards.length;
    const masteredMinutes = masteredCards.reduce(
      (sum, c) => sum + (c.estimatedMinutes || 0),
      0
    );
    const pct = total > 0 ? Math.round((masteredCount / total) * 100) : 0;
    return {
      hoursLabel: formatHoursFromMinutes(masteredMinutes),
      masteredCount,
      total,
      pct,
    };
  }, [visibleCards]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (pendingMasterCard) {
        setPendingMasterCard(null);
      } else if (convertingInboxItem) {
        setConvertingInboxItem(null);
      } else if (cardModalState.open) {
        setCardModalState((s) => ({ ...s, open: false }));
      } else if (folderModalOpen) {
        setFolderModalOpen(false);
      } else if (weeklyModalState.open) {
        setWeeklyModalState({ open: false, focusCardId: null });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    pendingMasterCard,
    convertingInboxItem,
    cardModalState.open,
    folderModalOpen,
    weeklyModalState.open,
  ]);

  const handleOpenCreateCard = (initialColumn: KanbanColumn = "planned") => {
    if (folders.length === 0) {
      setActionError(t("study.errNeedFolderForCard"));
      setFolderModalOpen(true);
      return;
    }
    setActionError(null);
    setCardModalState({ open: true, card: null, initialColumn });
  };

  const handleRequestMoveCard = async (
    card: StudyCard,
    targetColumn: KanbanColumn
  ) => {
    setActionError(null);
    if (targetColumn === "mastered" && card.outputNote.trim().length === 0) {
      setPendingMasterCard(card);
      return;
    }
    try {
      await moveCardToColumn(card, targetColumn);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : t("study.errMoveColumn")
      );
    }
  };

  const handleConfirmMastered = async (payload: MasterOutputPayload) => {
    if (!pendingMasterCard) return;
    await moveCardToColumn(pendingMasterCard, "mastered", payload);
    setPendingMasterCard(null);
  };

  const handleSaveCard = async (
    input: StudyCardInput,
    existingCard: StudyCard | null
  ) => {
    if (existingCard) {
      await updateCard(existingCard, input);
    } else {
      await createCard(input);
    }
  };

  const handleOpenConvertInbox = (item: StudyInboxItem) => {
    if (folders.length === 0) {
      setActionError(t("study.errNeedFolderForInbox"));
      setFolderModalOpen(true);
      return;
    }
    setActionError(null);
    setConvertingInboxItem(item);
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-16 rounded-md border border-outline-variant bg-surface-low animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="h-44 rounded-md border border-outline-variant bg-surface-low animate-pulse" />
          <div className="h-44 rounded-md border border-outline-variant bg-surface-low animate-pulse" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-80 rounded-md border border-outline-variant bg-surface-low animate-pulse"
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Header matching Stitch 09_web_study_kanban */}
      <header className="flex flex-col gap-6 pb-6 border-b border-outline-variant">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="font-editorial text-[28px] leading-[36px] md:text-[40px] md:leading-[48px] font-semibold tracking-tight text-on-surface">
              {t("study.title")}
            </h1>
            <p className="text-sm text-on-surface-variant">
              {t("study.subtitle")}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                setWeeklyModalState({ open: true, focusCardId: null })
              }
              className="inline-flex items-center justify-center gap-2 rounded border border-outline-variant bg-surface-low px-4 py-2 text-[13px] font-semibold text-on-surface transition-colors duration-120 hover:bg-surface-container cursor-pointer"
            >
              <CalendarDays className="h-4 w-4" />
              <span>{t("study.weeklySchedule")}</span>
            </button>
            <button
              type="button"
              onClick={() => handleOpenCreateCard("planned")}
              className="inline-flex items-center justify-center gap-2 rounded bg-primary px-4 py-2 text-[13px] font-semibold text-on-primary transition-opacity duration-120 hover:opacity-90 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>{t("study.addCard")}</span>
            </button>
          </div>
        </div>

        {/* Unified Filter Pills & Progress Summary Bar matching Stitch */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-4 rounded border border-outline-variant bg-surface-low">
          <div
            role="group"
            aria-label={t("study.filterTopicAria")}
            className="flex flex-wrap items-center gap-1.5"
          >
            <button
              type="button"
              onClick={() => setSelectedFolderId("all")}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors duration-120 cursor-pointer ${
                activeFolderFilter === "all"
                  ? "bg-surface-highest text-on-surface border border-outline-variant"
                  : "border border-transparent text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
              }`}
            >
              {t("common.all")}
            </button>

            {folders.map((folder) => {
              const active = activeFolderFilter === folder.id;
              const pastel = PASTEL_STYLES[folder.color];
              const count = cardCountByFolder.get(folder.id) ?? 0;

              return (
                <button
                  key={folder.id}
                  type="button"
                  onClick={() => setSelectedFolderId(folder.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-colors duration-120 cursor-pointer ${
                    active
                      ? "bg-surface-highest text-on-surface border border-outline-variant"
                      : "border border-transparent text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
                  }`}
                >
                  <span
                    className="h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: pastel.dotHex }}
                  />
                  <span>{folder.name}</span>
                  <span className="tabular-metric text-[11px] opacity-65">
                    {count}
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setFolderModalOpen(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-dashed border-outline-variant text-xs font-medium text-on-surface-variant hover:bg-surface-container hover:text-on-surface cursor-pointer"
            >
              <FolderPlus className="h-3.5 w-3.5" />
              {t("study.addTopic")}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <div className="flex items-center gap-2 text-xs tabular-metric">
              <span className="text-on-surface-variant">
                {t("study.hoursAccumulated", { hours: metrics.hoursLabel })}
              </span>
              <span className="text-outline-variant" aria-hidden="true">
                ·
              </span>
              <span className="text-[var(--pastel-green-fg)]">
                {t("study.masteredSummary", {
                  mastered: metrics.masteredCount,
                  total: metrics.total,
                  pct: metrics.pct,
                })}
              </span>
            </div>
            <div className="w-32 h-2 rounded-full bg-surface-highest overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--pastel-green-fg)] transition-all duration-150"
                style={{ width: `${metrics.pct}%` }}
              />
            </div>
          </div>
        </div>
      </header>

      {/* Error Banner */}
      {actionError && (
        <div className="flex items-center justify-between gap-2 rounded border border-error/40 bg-error-container px-3.5 py-2 text-xs text-on-error-container">
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError(null)}
            aria-label={t("study.closeError")}
            className="rounded p-0.5 hover:opacity-80 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* 2 Support Panels above Kanban Board */}
      <SupportPanels
        inbox={inbox}
        cards={cards}
        foldersById={foldersById}
        clientNow={clientNow}
        onAddInboxItem={addInboxItem}
        onDismissInboxItem={dismissInboxItem}
        onOpenConvertInbox={handleOpenConvertInbox}
        onCompleteReview={completeReview}
        onSelectCard={(card) =>
          setCardModalState({
            open: true,
            card,
            initialColumn: card.column,
          })
        }
      />

      {/* 4-Column Kanban Board */}
      <KanbanBoard
        cards={visibleCards}
        foldersById={foldersById}
        wipLimit={wipLimit}
        onCardClick={(card) =>
          setCardModalState({
            open: true,
            card,
            initialColumn: card.column,
          })
        }
        onRequestMoveCard={handleRequestMoveCard}
        onQuickScheduleCard={(card) =>
          setWeeklyModalState({ open: true, focusCardId: card.id })
        }
        onAddCardInColumn={(col) => handleOpenCreateCard(col)}
      />

      {/* Create / Edit StudyCard Modal */}
      {cardModalState.open && (
        <StudyCardModal
          key={cardModalState.card?.id ?? `new-${cardModalState.initialColumn}`}
          card={cardModalState.card}
          initialColumn={cardModalState.initialColumn}
          defaultFolderId={
            activeFolderFilter !== "all" ? activeFolderFilter : folders[0]?.id
          }
          currentWeekKey={currentWeekKey}
          folders={folders}
          yearGoals={yearGoals}
          year={year}
          onSave={handleSaveCard}
          onDelete={deleteCard}
          onClose={() => setCardModalState((s) => ({ ...s, open: false }))}
        />
      )}

      {/* Confirm Output Modal (when moving to mastered without outputNote) */}
      {pendingMasterCard && (
        <ConfirmOutputModal
          key={pendingMasterCard.id}
          card={pendingMasterCard}
          folder={foldersById.get(pendingMasterCard.folderId)}
          onConfirm={handleConfirmMastered}
          onCancel={() => setPendingMasterCard(null)}
        />
      )}

      {/* Convert Inbox Item -> StudyCard Modal */}
      {convertingInboxItem && (
        <ConvertInboxModal
          key={convertingInboxItem.id}
          item={convertingInboxItem}
          folders={folders}
          currentWeekKey={currentWeekKey}
          onConvert={convertInboxToCard}
          onClose={() => setConvertingInboxItem(null)}
        />
      )}

      {/* Folder Manager Modal */}
      {folderModalOpen && (
        <FolderManagerModal
          folders={folders}
          cards={cards}
          onCreateFolder={createFolder}
          onUpdateFolder={updateFolder}
          onDeleteFolder={deleteFolder}
          onClose={() => setFolderModalOpen(false)}
        />
      )}

      {/* Weekly Research Calendar Modal (All-day) */}
      {weeklyModalState.open && (
        <WeeklyCalendarModal
          key={`${currentWeekKey}-${weeklyModalState.focusCardId ?? "all"}`}
          cards={cards}
          foldersById={foldersById}
          sessions={sessions}
          initialWeekKey={currentWeekKey}
          initialFocusCardId={weeklyModalState.focusCardId}
          clientNow={clientNow}
          googleCalendarSettings={googleCalendarSettings}
          onToggleSession={toggleSession}
          onRemoveSession={removeSession}
          onToggleSessionCompleted={toggleSessionCompleted}
          onSaveGoogleEventIds={saveSessionGoogleEventIds}
          onClose={() => setWeeklyModalState({ open: false, focusCardId: null })}
        />
      )}
    </div>
  );
}
