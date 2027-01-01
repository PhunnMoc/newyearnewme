"use client";

import { useState } from "react";
import {
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  AlertTriangle,
  CalendarPlus,
  CheckSquare,
  Clock,
  GripVertical,
  Pin,
  Plus,
} from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { formatMonthShort } from "@/i18n";
import type { KanbanColumn, StudyCard, StudyFolder } from "@/types/domain";
import {
  KANBAN_COLUMNS,
  OUTPUT_TYPE_META,
  PASTEL_STYLES,
} from "./constants";

interface KanbanBoardProps {
  cards: StudyCard[];
  foldersById: Map<string, StudyFolder>;
  wipLimit: number;
  onCardClick: (card: StudyCard) => void;
  onRequestMoveCard: (card: StudyCard, targetColumn: KanbanColumn) => void;
  onQuickScheduleCard: (card: StudyCard) => void;
  onAddCardInColumn: (column: KanbanColumn) => void;
}

export function KanbanBoard({
  cards,
  foldersById,
  wipLimit,
  onCardClick,
  onRequestMoveCard,
  onQuickScheduleCard,
  onAddCardInColumn,
}: KanbanBoardProps) {
  const { t } = useLocale();
  const [activeCardId, setActiveCardId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(KeyboardSensor)
  );

  const activeCard = activeCardId
    ? cards.find((c) => c.id === activeCardId) ?? null
    : null;

  const handleDragStart = (event: DragStartEvent) => {
    setActiveCardId(String(event.active.id));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveCardId(null);
    if (!over) return;

    const draggedCard = cards.find((c) => c.id === String(active.id));
    if (!draggedCard) return;

    const overId = String(over.id);
    const isColumnId = KANBAN_COLUMNS.some((col) => col.id === overId);
    const targetColumn: KanbanColumn | null = isColumnId
      ? (overId as KanbanColumn)
      : cards.find((c) => c.id === overId)?.column ?? null;

    if (!targetColumn || targetColumn === draggedCard.column) return;
    onRequestMoveCard(draggedCard, targetColumn);
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActiveCardId(null)}
    >
      <section
        aria-label={t("study.kanbanAria")}
        className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start"
      >
        {KANBAN_COLUMNS.map((col) => {
          const colCards = cards.filter((c) => c.column === col.id);
          return (
            <KanbanColumnDroppable
              key={col.id}
              columnId={col.id}
              label={t(col.labelKey)}
              cards={colCards}
              foldersById={foldersById}
              wipLimit={col.id === "learning" ? wipLimit : null}
              onCardClick={onCardClick}
              onRequestMoveCard={onRequestMoveCard}
              onQuickScheduleCard={onQuickScheduleCard}
              onAddCard={() => onAddCardInColumn(col.id)}
            />
          );
        })}
      </section>

      <DragOverlay dropAnimation={null}>
        {activeCard ? (
          <div className="w-[300px] opacity-95">
            <StudyCardSurface
              card={activeCard}
              folder={foldersById.get(activeCard.folderId)}
              isDraggingOverlay
            />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

interface KanbanColumnDroppableProps {
  columnId: KanbanColumn;
  label: string;
  cards: StudyCard[];
  foldersById: Map<string, StudyFolder>;
  wipLimit: number | null;
  onCardClick: (card: StudyCard) => void;
  onRequestMoveCard: (card: StudyCard, targetColumn: KanbanColumn) => void;
  onQuickScheduleCard: (card: StudyCard) => void;
  onAddCard: () => void;
}

function KanbanColumnDroppable({
  columnId,
  label,
  cards,
  foldersById,
  wipLimit,
  onCardClick,
  onRequestMoveCard,
  onQuickScheduleCard,
  onAddCard,
}: KanbanColumnDroppableProps) {
  const { t } = useLocale();
  const { isOver, setNodeRef } = useDroppable({ id: columnId });
  const isOverWip = wipLimit !== null && cards.length > wipLimit;

  return (
    <div
      ref={setNodeRef}
      className={`flex flex-col rounded-md border transition-colors duration-120 min-h-[360px] ${
        isOver
          ? "border-outline bg-surface-high/60"
          : isOverWip
          ? "border-[var(--pastel-coral-fg)]/45 bg-surface-low"
          : "border-outline-variant bg-surface-low"
      }`}
    >
      {/* Column Header */}
      <div className="flex items-center justify-between gap-2 border-b border-outline-variant px-3 py-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-on-surface truncate">
            {label}
          </h3>
          {wipLimit !== null ? (
            <span
              title={
                isOverWip
                  ? t("study.wipOverTitle", {
                      count: cards.length,
                      limit: wipLimit,
                    })
                  : t("study.wipLimitTitle", { limit: wipLimit })
              }
              className="tabular-metric inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-semibold"
              style={
                isOverWip
                  ? PASTEL_STYLES.coral.badgeStyle
                  : PASTEL_STYLES.amber.badgeStyle
              }
            >
              {isOverWip && <AlertTriangle className="h-3 w-3" />}
              {cards.length}/{wipLimit}
            </span>
          ) : (
            <span className="tabular-metric rounded bg-surface-container px-1.5 py-0.5 text-[11px] font-medium text-on-surface-variant">
              {cards.length}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onAddCard}
          title={t("study.addCardToCol", { label })}
          aria-label={t("study.addCardToCol", { label })}
          className="rounded p-1 text-on-surface-variant transition-colors duration-120 hover:bg-surface-container hover:text-on-surface cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>

      {isOverWip && (
        <div
          className="flex items-center gap-1.5 border-b border-outline-variant/60 px-3 py-1.5 text-[11px] font-medium"
          style={PASTEL_STYLES.coral.badgeStyle}
        >
          <AlertTriangle className="h-3 w-3 shrink-0" />
          <span>{t("study.wipOverBanner", { limit: wipLimit })}</span>
        </div>
      )}

      {/* Cards list */}
      <div className="flex-1 space-y-2.5 p-2.5">
        {cards.length === 0 ? (
          <div className="flex h-28 flex-col items-center justify-center rounded border border-dashed border-outline-variant/70 px-3 text-center text-xs text-outline">
            <span>{t("study.dragCardHere")}</span>
          </div>
        ) : (
          cards.map((card) => (
            <DraggableStudyCard
              key={card.id}
              card={card}
              folder={foldersById.get(card.folderId)}
              onClick={() => onCardClick(card)}
              onMoveColumn={(nextCol) => onRequestMoveCard(card, nextCol)}
              onQuickSchedule={() => onQuickScheduleCard(card)}
            />
          ))
        )}
      </div>
    </div>
  );
}

interface DraggableStudyCardProps {
  card: StudyCard;
  folder?: StudyFolder;
  onClick: () => void;
  onMoveColumn: (column: KanbanColumn) => void;
  onQuickSchedule: () => void;
}

function DraggableStudyCard({
  card,
  folder,
  onClick,
  onMoveColumn,
  onQuickSchedule,
}: DraggableStudyCardProps) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: card.id,
    data: { card },
  });

  return (
    <div
      ref={setNodeRef}
      className={isDragging ? "opacity-35" : "opacity-100"}
    >
      <StudyCardSurface
        card={card}
        folder={folder}
        dragHandleProps={{ ...attributes, ...listeners }}
        onClick={onClick}
        onMoveColumn={onMoveColumn}
        onQuickSchedule={onQuickSchedule}
      />
    </div>
  );
}

interface StudyCardSurfaceProps {
  card: StudyCard;
  folder?: StudyFolder;
  dragHandleProps?: Record<string, unknown>;
  isDraggingOverlay?: boolean;
  onClick?: () => void;
  onMoveColumn?: (column: KanbanColumn) => void;
  onQuickSchedule?: () => void;
}

function StudyCardSurface({
  card,
  folder,
  dragHandleProps,
  isDraggingOverlay = false,
  onClick,
  onMoveColumn,
  onQuickSchedule,
}: StudyCardSurfaceProps) {
  const { locale, t } = useLocale();
  const pastel = PASTEL_STYLES[folder?.color ?? "blue"];
  const totalChecklist = card.checklist.length;
  const doneChecklist = card.checklist.filter((item) => item.done).length;
  const checklistPct =
    totalChecklist > 0 ? Math.round((doneChecklist / totalChecklist) * 100) : 0;
  const outputMeta = OUTPUT_TYPE_META[card.outputType];
  const weekTag = card.targetWeekKey?.split("-")[1];

  return (
    <article
      className={`group rounded-md border p-3 transition-colors duration-120 ${
        isDraggingOverlay
          ? "border-outline bg-surface-high"
          : "border-outline-variant bg-surface-container hover:border-outline"
      }`}
    >
      {/* Top row: Folder pill + Pinned month + Drag grip */}
      <div className="flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
          <span
            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold max-w-[130px] truncate"
            style={pastel.badgeStyle}
          >
            <span
              className="h-1.5 w-1.5 shrink-0 rounded-full"
              style={{ backgroundColor: pastel.dotHex }}
            />
            <span className="truncate">
              {folder?.name ?? t("study.uncategorized")}
            </span>
          </span>

          {card.pinnedMonth ? (
            <span
              title={t("study.pinnedToHome", {
                month: formatMonthShort(locale, card.pinnedMonth),
              })}
              className="tabular-metric inline-flex items-center gap-0.5 rounded border border-outline-variant bg-surface-low px-1.5 py-0.5 text-[10px] font-medium text-on-surface-variant"
            >
              <Pin className="h-2.5 w-2.5" />
              {formatMonthShort(locale, card.pinnedMonth)}
            </span>
          ) : null}

          {weekTag ? (
            <span className="tabular-metric text-[10px] text-outline">
              {weekTag}
            </span>
          ) : null}
        </div>

        <button
          type="button"
          aria-label={t("study.dragCardAria")}
          className="shrink-0 cursor-grab rounded p-0.5 text-outline hover:bg-surface-high hover:text-on-surface active:cursor-grabbing"
          {...dragHandleProps}
        >
          <GripVertical className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Card Title (click opens Edit Modal) */}
      <button
        type="button"
        onClick={onClick}
        className="mt-2 block w-full text-left text-sm font-semibold leading-snug text-on-surface hover:underline cursor-pointer"
      >
        {card.title}
      </button>

      {/* Micro-checklist progress */}
      {totalChecklist > 0 && (
        <div className="mt-2.5">
          <div className="flex items-center justify-between text-[11px] text-on-surface-variant">
            <span className="inline-flex items-center gap-1">
              <CheckSquare className="h-3 w-3" />
              {t("study.checklist")}
            </span>
            <span className="tabular-metric">
              {doneChecklist}/{totalChecklist}
            </span>
          </div>
          <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-surface-highest">
            <div
              className="h-full rounded-full transition-all duration-150"
              style={{
                width: `${checklistPct}%`,
                backgroundColor: pastel.dotHex,
              }}
            />
          </div>
        </div>
      )}

      {/* Output Type + Minutes + Quick Schedule */}
      <div className="mt-3 flex items-center justify-between gap-2 pt-2 border-t border-outline-variant/60">
        <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
          <span className="rounded border border-outline-variant bg-surface-low px-1.5 py-0.5 text-[10px] font-medium text-on-surface-variant truncate">
            {t(outputMeta.labelKey)}
          </span>
          <span className="tabular-metric inline-flex items-center gap-0.5 text-[11px] text-outline">
            <Clock className="h-3 w-3" />
            {t("study.minutesShort", { minutes: card.estimatedMinutes })}
          </span>
        </div>

        {onQuickSchedule && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onQuickSchedule();
            }}
            title={t("study.quickScheduleTitle")}
            className="inline-flex shrink-0 items-center gap-1 rounded border border-outline-variant bg-surface-low px-1.5 py-0.5 text-[10px] font-semibold text-on-surface-variant transition-colors duration-120 hover:border-outline hover:bg-surface-high hover:text-on-surface cursor-pointer"
          >
            <CalendarPlus className="h-3 w-3" />
            {t("study.quickScheduleBtn")}
          </button>
        )}
      </div>

      {/* Accessible Quick Column Move Dropdown */}
      {onMoveColumn && (
        <div className="mt-2 flex items-center justify-between gap-2">
          <label
            htmlFor={`move-${card.id}`}
            className="text-[10px] text-outline"
          >
            {t("study.moveColumn")}
          </label>
          <select
            id={`move-${card.id}`}
            aria-label={t("study.moveColumnAria", { title: card.title })}
            value={card.column}
            onChange={(e) => onMoveColumn(e.target.value as KanbanColumn)}
            className="rounded border border-outline-variant bg-surface-low px-1.5 py-0.5 text-[11px] text-on-surface-variant focus:border-outline focus:outline-none cursor-pointer"
          >
            {KANBAN_COLUMNS.map((col) => (
              <option key={col.id} value={col.id}>
                {t(col.labelKey)}
              </option>
            ))}
          </select>
        </div>
      )}
    </article>
  );
}
