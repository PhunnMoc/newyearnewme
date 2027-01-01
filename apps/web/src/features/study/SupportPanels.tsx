"use client";

import { useState, type FormEvent } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Inbox,
  Plus,
  RotateCw,
  Smartphone,
  Globe,
  X,
} from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { formatDateShort } from "@/i18n";
import { isReviewDue, toDate } from "@/lib/domain";
import type { StudyCard, StudyFolder, StudyInboxItem } from "@/types/domain";
import { PASTEL_STYLES } from "./constants";

interface SupportPanelsProps {
  inbox: StudyInboxItem[];
  cards: StudyCard[];
  foldersById: Map<string, StudyFolder>;
  clientNow: Date | null;
  onAddInboxItem: (content: string) => Promise<void>;
  onDismissInboxItem: (itemId: string) => Promise<void>;
  onOpenConvertInbox: (item: StudyInboxItem) => void;
  onCompleteReview: (card: StudyCard) => Promise<void>;
  onSelectCard: (card: StudyCard) => void;
}

export function SupportPanels({
  inbox,
  cards,
  foldersById,
  clientNow,
  onAddInboxItem,
  onDismissInboxItem,
  onOpenConvertInbox,
  onCompleteReview,
  onSelectCard,
}: SupportPanelsProps) {
  const { locale, t } = useLocale();
  const [quickInput, setQuickInput] = useState("");
  const [adding, setAdding] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const pendingInbox = inbox.filter((item) => item.status === "pending");

  const dueReviewCards = clientNow
    ? cards
        .filter((card) => isReviewDue(card, clientNow))
        .sort((a, b) => {
          const da = toDate(a.nextReviewAt)?.getTime() ?? 0;
          const db = toDate(b.nextReviewAt)?.getTime() ?? 0;
          return da - db;
        })
    : [];

  const nextUpcomingReviewDate = (() => {
    if (!clientNow || dueReviewCards.length > 0) return null;
    const upcoming = cards
      .filter((c) => c.column === "mastered" && c.nextReviewAt)
      .map((c) => toDate(c.nextReviewAt))
      .filter((d): d is Date => Boolean(d && d.getTime() > clientNow.getTime()))
      .sort((a, b) => a.getTime() - b.getTime());
    return upcoming[0] ?? null;
  })();

  const handleQuickAdd = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = quickInput.trim();
    if (!trimmed || adding) return;
    setAdding(true);
    try {
      await onAddInboxItem(trimmed);
      setQuickInput("");
    } finally {
      setAdding(false);
    }
  };

  const handleDismiss = async (itemId: string) => {
    setBusyId(itemId);
    try {
      await onDismissInboxItem(itemId);
    } finally {
      setBusyId(null);
    }
  };

  const handleDoneReview = async (card: StudyCard) => {
    setBusyId(card.id);
    try {
      await onCompleteReview(card);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section
      aria-label={t("study.supportAria")}
      className="grid grid-cols-1 lg:grid-cols-2 gap-4"
    >
      {/* Panel 1: Braindump Inbox */}
      <div className="flex flex-col rounded-md border border-outline-variant bg-surface-low p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Inbox className="h-4 w-4 shrink-0 text-on-surface-variant" />
            <h2 className="text-sm font-semibold text-on-surface truncate">
              {t("study.inboxTitle")}
            </h2>
          </div>
          <span
            className="tabular-metric shrink-0 rounded px-2 py-0.5 text-xs font-medium"
            style={
              pendingInbox.length > 0
                ? PASTEL_STYLES.blue.badgeStyle
                : undefined
            }
          >
            {t("study.inboxPendingCount", { count: pendingInbox.length })}
          </span>
        </div>

        <form onSubmit={handleQuickAdd} className="mt-3 flex gap-2">
          <input
            type="text"
            value={quickInput}
            onChange={(e) => setQuickInput(e.target.value)}
            maxLength={2000}
            placeholder={t("study.inboxPlaceholder")}
            className="flex-1 min-w-0 rounded border border-outline-variant bg-surface-container px-2.5 py-1.5 text-xs text-on-surface placeholder:text-outline focus:border-outline focus:outline-none"
          />
          <button
            type="submit"
            disabled={!quickInput.trim() || adding}
            className="inline-flex items-center gap-1 rounded border border-outline-variant bg-surface-container px-2.5 py-1.5 text-xs font-semibold text-on-surface transition-colors duration-120 hover:bg-surface-high disabled:opacity-40 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            {t("common.add")}
          </button>
        </form>

        <div className="mt-3 flex-1 space-y-2 max-h-44 overflow-y-auto pr-0.5">
          {pendingInbox.length === 0 ? (
            <p className="rounded border border-dashed border-outline-variant/70 px-3 py-4 text-center text-xs text-outline">
              {t("study.inboxEmpty")}
            </p>
          ) : (
            pendingInbox.map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-2.5 rounded border border-outline-variant/70 bg-surface-container px-3 py-2 transition-colors duration-120 hover:border-outline"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-xs leading-relaxed text-on-surface break-words line-clamp-2">
                    {item.content}
                  </p>
                  <div className="mt-1.5 flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded border border-outline-variant/80 bg-surface-low px-1.5 py-0.5 text-[10px] font-medium text-on-surface-variant">
                      {item.source === "android" ? (
                        <>
                          <Smartphone className="h-2.5 w-2.5" />
                          Android
                        </>
                      ) : (
                        <>
                          <Globe className="h-2.5 w-2.5" />
                          Web
                        </>
                      )}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0 pt-0.5">
                  <button
                    type="button"
                    onClick={() => onOpenConvertInbox(item)}
                    className="inline-flex items-center gap-1 rounded bg-primary px-2 py-1 text-[11px] font-semibold text-on-primary transition-opacity duration-120 hover:opacity-90 cursor-pointer"
                  >
                    {t("study.inboxCreateCard")}
                    <ArrowRight className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    disabled={busyId === item.id}
                    onClick={() => handleDismiss(item.id)}
                    title={t("study.inboxDismiss")}
                    aria-label={t("study.inboxDismissAria")}
                    className="rounded border border-outline-variant p-1 text-outline transition-colors duration-120 hover:bg-surface-high hover:text-on-surface disabled:opacity-40 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Panel 2: Spaced Review Queue (30/60 days) */}
      <div className="flex flex-col rounded-md border border-outline-variant bg-surface-low p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <RotateCw className="h-4 w-4 shrink-0 text-on-surface-variant" />
            <h2 className="text-sm font-semibold text-on-surface truncate">
              {t("study.reviewTitle")}
            </h2>
          </div>
          <span
            className="tabular-metric shrink-0 rounded px-2 py-0.5 text-xs font-medium"
            style={
              dueReviewCards.length > 0
                ? PASTEL_STYLES.amber.badgeStyle
                : PASTEL_STYLES.green.badgeStyle
            }
          >
            {t("study.reviewDueCount", { count: dueReviewCards.length })}
          </span>
        </div>

        <p className="mt-1.5 text-[11px] text-on-surface-variant">
          {t("study.reviewDesc")}
        </p>

        <div className="mt-3 flex-1 space-y-2 max-h-44 overflow-y-auto pr-0.5">
          {dueReviewCards.length === 0 ? (
            <div className="rounded border border-dashed border-outline-variant/70 px-3 py-4 text-center text-xs text-outline">
              <p>{t("study.reviewEmpty")}</p>
              {nextUpcomingReviewDate && (
                <p className="tabular-metric mt-1 text-[11px] text-on-surface-variant">
                  {t("study.reviewNextDate", {
                    date: formatDateShort(locale, nextUpcomingReviewDate),
                  })}
                </p>
              )}
            </div>
          ) : (
            dueReviewCards.map((card) => {
              const folder = foldersById.get(card.folderId);
              const pastel = PASTEL_STYLES[folder?.color ?? "blue"];
              const interval = card.reviewIntervalDays ?? 30;
              const nextDate = toDate(card.nextReviewAt);
              const overdueDays =
                clientNow && nextDate
                  ? Math.max(
                      0,
                      Math.floor(
                        (clientNow.getTime() - nextDate.getTime()) / 86_400_000
                      )
                    )
                  : 0;

              return (
                <div
                  key={card.id}
                  className="flex items-center justify-between gap-2.5 rounded border border-outline-variant/70 bg-surface-container px-3 py-2 transition-colors duration-120 hover:border-outline"
                >
                  <button
                    type="button"
                    onClick={() => onSelectCard(card)}
                    className="min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-1.5">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: pastel.dotHex }}
                      />
                      <span className="truncate text-xs font-semibold text-on-surface hover:underline">
                        {card.title}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-2">
                      <span
                        className="tabular-metric rounded px-1.5 py-0.5 text-[10px] font-medium"
                        style={PASTEL_STYLES.amber.badgeStyle}
                      >
                        {t("study.reviewDays", { days: interval })}
                      </span>
                      <span className="tabular-metric text-[11px] text-outline">
                        {overdueDays > 0
                          ? t("study.reviewOverdue", { days: overdueDays })
                          : t("study.reviewDueToday")}
                      </span>
                    </div>
                  </button>
                  <button
                    type="button"
                    disabled={busyId === card.id}
                    onClick={() => handleDoneReview(card)}
                    className="inline-flex shrink-0 items-center gap-1 rounded border border-outline-variant bg-surface-low px-2.5 py-1.5 text-[11px] font-semibold text-on-surface transition-colors duration-120 hover:bg-surface-high disabled:opacity-40 cursor-pointer"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {t("study.reviewMarkDone")}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
