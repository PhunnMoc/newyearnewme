"use client";

import { useState, type FormEvent } from "react";
import {
  CheckSquare,
  ExternalLink,
  Link2,
  Pin,
  Plus,
  Square,
  Trash2,
  X,
} from "lucide-react";
import { toDate } from "@/lib/domain";
import type {
  KanbanColumn,
  StudyCard,
  StudyChecklistItem,
  StudyFolder,
  StudyLink,
  StudyOutputType,
  YearlyGoal,
} from "@/types/domain";
import {
  formatDateDdMmYyyy,
  ISO_WEEK_REGEX,
  KANBAN_COLUMNS,
  OUTPUT_TYPE_META,
  OUTPUT_TYPES,
  PASTEL_STYLES,
} from "./constants";
import type { StudyCardInput } from "./useStudyData";

interface StudyCardModalProps {
  card: StudyCard | null;
  initialColumn?: KanbanColumn;
  defaultFolderId?: string;
  currentWeekKey?: string;
  folders: StudyFolder[];
  yearGoals: YearlyGoal[];
  year: number;
  onSave: (input: StudyCardInput, existingCard: StudyCard | null) => Promise<void>;
  onDelete?: (cardId: string) => Promise<void>;
  onClose: () => void;
}

const MINUTE_PRESETS = [60, 120, 180, 240];

export function StudyCardModal({
  card,
  initialColumn = "planned",
  defaultFolderId,
  currentWeekKey,
  folders,
  yearGoals,
  year,
  onSave,
  onDelete,
  onClose,
}: StudyCardModalProps) {
  const [title, setTitle] = useState(card?.title ?? "");
  const [folderId, setFolderId] = useState(
    card?.folderId ?? defaultFolderId ?? folders[0]?.id ?? ""
  );
  const [column, setColumn] = useState<KanbanColumn>(
    card?.column ?? initialColumn
  );
  const [outputType, setOutputType] = useState<StudyOutputType>(
    card?.outputType ?? "summary"
  );
  const [estimatedMinutes, setEstimatedMinutes] = useState<number>(
    card?.estimatedMinutes ?? 120
  );
  const [targetWeekKey, setTargetWeekKey] = useState(
    card?.targetWeekKey ?? (card ? "" : currentWeekKey ?? "")
  );
  const [checklist, setChecklist] = useState<StudyChecklistItem[]>(
    card?.checklist ?? []
  );
  const [newCheckText, setNewCheckText] = useState("");
  const [links, setLinks] = useState<StudyLink[]>(card?.links ?? []);
  const [newLinkTitle, setNewLinkTitle] = useState("");
  const [newLinkUrl, setNewLinkUrl] = useState("");
  const [pinnedGoalId, setPinnedGoalId] = useState(card?.pinnedGoalId ?? "");
  const [outputNote, setOutputNote] = useState(card?.outputNote ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAddChecklistItem = () => {
    const text = newCheckText.trim();
    if (!text) return;
    if (checklist.length >= 100) {
      setError("Tối đa 100 mục trong Micro-checklist.");
      return;
    }
    const id =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? `ck-${crypto.randomUUID().slice(0, 8)}`
        : `ck-${Date.now()}`;
    setChecklist((prev) => [...prev, { id, text, done: false }]);
    setNewCheckText("");
  };

  const handleToggleChecklistItem = (id: string) => {
    setChecklist((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, done: !item.done } : item
      )
    );
  };

  const handleRemoveChecklistItem = (id: string) => {
    setChecklist((prev) => prev.filter((item) => item.id !== id));
  };

  const handleAddLink = () => {
    const rawUrl = newLinkUrl.trim();
    if (!rawUrl) return;
    if (links.length >= 50) {
      setError("Tối đa 50 link tài liệu.");
      return;
    }
    const normalizedUrl = /^https?:\/\//i.test(rawUrl)
      ? rawUrl
      : `https://${rawUrl}`;
    const label = newLinkTitle.trim() || normalizedUrl.replace(/^https?:\/\//i, "");
    setLinks((prev) => [...prev, { title: label, url: normalizedUrl }]);
    setNewLinkTitle("");
    setNewLinkUrl("");
  };

  const handleRemoveLink = (index: number) => {
    setLinks((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError("Vui lòng nhập tên thẻ học tập.");
      return;
    }
    if (!folderId) {
      setError("Vui lòng chọn Chủ đề/Folder.");
      return;
    }
    const cleanWeek = targetWeekKey.trim();
    if (cleanWeek && !ISO_WEEK_REGEX.test(cleanWeek)) {
      setError("Tuần dự kiến phải đúng định dạng YYYY-Www (VD: 2026-W23).");
      return;
    }
    if (column === "mastered" && !outputNote.trim()) {
      setError(
        "Cột Đã nắm vững yêu cầu nhập mô tả hoặc link sản phẩm đầu ra (outputNote)."
      );
      return;
    }

    const selectedGoal = yearGoals.find((g) => g.id === pinnedGoalId);

    setError(null);
    setSubmitting(true);
    try {
      await onSave(
        {
          title: trimmedTitle,
          folderId,
          column,
          estimatedMinutes: Math.max(0, Math.round(estimatedMinutes || 0)),
          checklist,
          links,
          outputType,
          outputNote: outputNote.trim(),
          targetWeekKey: cleanWeek || undefined,
          pinnedGoalId: selectedGoal
            ? selectedGoal.id
            : pinnedGoalId && card?.pinnedGoalId === pinnedGoalId
            ? card.pinnedGoalId
            : undefined,
          pinnedYear: selectedGoal
            ? selectedGoal.year
            : pinnedGoalId && card?.pinnedGoalId === pinnedGoalId
            ? card.pinnedYear
            : undefined,
          pinnedMonth: selectedGoal
            ? selectedGoal.month
            : pinnedGoalId && card?.pinnedGoalId === pinnedGoalId
            ? card.pinnedMonth
            : undefined,
        },
        card
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể lưu thẻ.");
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!card || !onDelete) return;
    setSubmitting(true);
    try {
      await onDelete(card.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể xoá thẻ.");
      setSubmitting(false);
    }
  };

  const nextReviewDate = card ? toDate(card.nextReviewAt) : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="study-card-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-md border border-outline-variant bg-surface-container">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-outline-variant px-6 py-4">
          <h2
            id="study-card-modal-title"
            className="font-editorial text-xl font-semibold text-on-surface"
          >
            {card ? "Chi tiết thẻ học tập" : "Thêm thẻ học tập"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="rounded p-1 text-on-surface-variant hover:bg-surface-high hover:text-on-surface cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form Body */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto px-6 py-5 space-y-5"
        >
          {/* Title */}
          <div>
            <label
              htmlFor="card-title"
              className="block text-xs font-semibold text-on-surface"
            >
              Tên mục tiêu học tập <span className="text-error">*</span>
            </label>
            <input
              id="card-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={200}
              placeholder="VD: System Design — Caching & CDN"
              className="mt-1.5 w-full rounded border border-outline-variant bg-surface-low px-3 py-2 text-sm text-on-surface placeholder:text-outline focus:border-outline focus:outline-none"
              autoFocus
            />
          </div>

          {/* Folder & Column */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="card-folder"
                className="block text-xs font-semibold text-on-surface"
              >
                Chủ đề / Folder <span className="text-error">*</span>
              </label>
              <select
                id="card-folder"
                value={folderId}
                onChange={(e) => setFolderId(e.target.value)}
                className="mt-1.5 w-full rounded border border-outline-variant bg-surface-low px-3 py-2 text-sm text-on-surface focus:border-outline focus:outline-none"
              >
                {folders.map((folder) => (
                  <option key={folder.id} value={folder.id}>
                    {folder.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="card-column"
                className="block text-xs font-semibold text-on-surface"
              >
                Cột Kanban
              </label>
              <select
                id="card-column"
                value={column}
                onChange={(e) => setColumn(e.target.value as KanbanColumn)}
                className="mt-1.5 w-full rounded border border-outline-variant bg-surface-low px-3 py-2 text-sm text-on-surface focus:border-outline focus:outline-none"
              >
                {KANBAN_COLUMNS.map((col) => (
                  <option key={col.id} value={col.id}>
                    {col.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Estimated minutes & Target week */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="card-minutes"
                className="block text-xs font-semibold text-on-surface"
              >
                Thời lượng dự kiến (phút)
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <input
                  id="card-minutes"
                  type="number"
                  min={0}
                  max={100000}
                  step={15}
                  value={estimatedMinutes}
                  onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
                  className="tabular-metric w-28 rounded border border-outline-variant bg-surface-low px-3 py-2 text-sm text-on-surface focus:border-outline focus:outline-none"
                />
                <div className="flex flex-wrap gap-1">
                  {MINUTE_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setEstimatedMinutes(preset)}
                      className={`tabular-metric rounded border px-2 py-1 text-[11px] cursor-pointer ${
                        estimatedMinutes === preset
                          ? "border-primary bg-surface-high text-on-surface"
                          : "border-outline-variant bg-surface-low text-on-surface-variant hover:border-outline"
                      }`}
                    >
                      {preset}p
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="card-week"
                  className="block text-xs font-semibold text-on-surface"
                >
                  Tuần học dự kiến (ISO)
                </label>
                {currentWeekKey && (
                  <button
                    type="button"
                    onClick={() => setTargetWeekKey(currentWeekKey)}
                    className="tabular-metric text-[11px] text-on-surface-variant hover:text-on-surface underline cursor-pointer"
                  >
                    Tuần này ({currentWeekKey})
                  </button>
                )}
              </div>
              <input
                id="card-week"
                type="text"
                value={targetWeekKey}
                onChange={(e) => setTargetWeekKey(e.target.value)}
                placeholder="VD: 2026-W23"
                className="tabular-metric mt-1.5 w-full rounded border border-outline-variant bg-surface-low px-3 py-2 text-sm text-on-surface placeholder:text-outline focus:border-outline focus:outline-none"
              />
            </div>
          </div>

          {/* Pin to Home Goal */}
          <div>
            <label
              htmlFor="card-pin-goal"
              className="flex items-center gap-1.5 text-xs font-semibold text-on-surface"
            >
              <Pin className="h-3.5 w-3.5" />
              Ghim lên Mục tiêu Home (Năm {year})
            </label>
            <select
              id="card-pin-goal"
              value={pinnedGoalId}
              onChange={(e) => setPinnedGoalId(e.target.value)}
              className="mt-1.5 w-full rounded border border-outline-variant bg-surface-low px-3 py-2 text-sm text-on-surface focus:border-outline focus:outline-none"
            >
              <option value="">Không ghim</option>
              {yearGoals.map((g) => (
                <option key={g.id} value={g.id}>
                  T{g.month} · {g.title}{" "}
                  {g.status === "done" ? "(Đã xong)" : ""}
                </option>
              ))}
            </select>
            <p className="mt-1 text-[11px] text-outline">
              Khi thẻ chuyển sang <strong>Đã nắm vững</strong>, mục tiêu được
              ghim trên Home sẽ tự động đánh dấu <strong>Hoàn thành</strong>.
            </p>
          </div>

          {/* Micro-checklist CRUD */}
          <div className="rounded border border-outline-variant bg-surface-low p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-on-surface">
                Micro-checklist
              </span>
              <span className="tabular-metric text-[11px] text-on-surface-variant">
                {checklist.filter((i) => i.done).length}/{checklist.length}
              </span>
            </div>

            {checklist.length > 0 && (
              <ul className="mt-2.5 space-y-1.5">
                {checklist.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded border border-outline-variant/60 bg-surface-container px-2.5 py-1.5"
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleChecklistItem(item.id)}
                      className="flex min-w-0 flex-1 items-center gap-2 text-left text-xs cursor-pointer"
                    >
                      {item.done ? (
                        <CheckSquare className="h-3.5 w-3.5 shrink-0 text-on-surface" />
                      ) : (
                        <Square className="h-3.5 w-3.5 shrink-0 text-outline" />
                      )}
                      <span
                        className={
                          item.done
                            ? "line-through text-outline"
                            : "text-on-surface"
                        }
                      >
                        {item.text}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveChecklistItem(item.id)}
                      aria-label="Xoá mục checklist"
                      className="rounded p-0.5 text-outline hover:text-on-surface cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-2.5 flex gap-2">
              <input
                type="text"
                value={newCheckText}
                onChange={(e) => setNewCheckText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddChecklistItem();
                  }
                }}
                placeholder="Thêm bước nhỏ (VD: Đọc chương 2, làm lab...)"
                className="flex-1 rounded border border-outline-variant bg-surface-container px-2.5 py-1.5 text-xs text-on-surface placeholder:text-outline focus:border-outline focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddChecklistItem}
                disabled={!newCheckText.trim()}
                className="inline-flex items-center gap-1 rounded border border-outline-variant bg-surface-container px-2.5 py-1.5 text-xs font-semibold text-on-surface hover:bg-surface-high disabled:opacity-40 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Thêm
              </button>
            </div>
          </div>

          {/* Links CRUD */}
          <div className="rounded border border-outline-variant bg-surface-low p-3.5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-on-surface">
                <Link2 className="h-3.5 w-3.5" />
                Tài liệu & Đường dẫn
              </span>
              <span className="tabular-metric text-[11px] text-on-surface-variant">
                {links.length}
              </span>
            </div>

            {links.length > 0 && (
              <ul className="mt-2.5 space-y-1.5">
                {links.map((link, idx) => (
                  <li
                    key={`${link.url}-${idx}`}
                    className="flex items-center justify-between gap-2 rounded border border-outline-variant/60 bg-surface-container px-2.5 py-1.5"
                  >
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex min-w-0 flex-1 items-center gap-1.5 text-xs text-on-surface hover:underline"
                    >
                      <ExternalLink className="h-3 w-3 shrink-0 text-outline" />
                      <span className="truncate font-medium">{link.title}</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => handleRemoveLink(idx)}
                      aria-label="Xoá liên kết"
                      className="rounded p-0.5 text-outline hover:text-on-surface cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-[1fr_1.4fr_auto] gap-2">
              <input
                type="text"
                value={newLinkTitle}
                onChange={(e) => setNewLinkTitle(e.target.value)}
                placeholder="Tên tài liệu"
                className="rounded border border-outline-variant bg-surface-container px-2.5 py-1.5 text-xs text-on-surface placeholder:text-outline focus:border-outline focus:outline-none"
              />
              <input
                type="text"
                value={newLinkUrl}
                onChange={(e) => setNewLinkUrl(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddLink();
                  }
                }}
                placeholder="https://..."
                className="rounded border border-outline-variant bg-surface-container px-2.5 py-1.5 text-xs text-on-surface placeholder:text-outline focus:border-outline focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddLink}
                disabled={!newLinkUrl.trim()}
                className="inline-flex items-center justify-center gap-1 rounded border border-outline-variant bg-surface-container px-2.5 py-1.5 text-xs font-semibold text-on-surface hover:bg-surface-high disabled:opacity-40 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Thêm
              </button>
            </div>
          </div>

          {/* Output Type & Output Note */}
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-on-surface">
                Loại sản phẩm đầu ra
              </label>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                {OUTPUT_TYPES.map((type) => {
                  const active = outputType === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setOutputType(type)}
                      className={`rounded border px-2.5 py-2 text-xs font-medium transition-colors duration-120 cursor-pointer ${
                        active
                          ? "border-primary bg-surface-high text-on-surface"
                          : "border-outline-variant bg-surface-low text-on-surface-variant hover:border-outline"
                      }`}
                    >
                      {OUTPUT_TYPE_META[type].label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="card-output-note"
                className="block text-xs font-semibold text-on-surface"
              >
                Ghi chú / Link sản phẩm đầu ra{" "}
                {column === "mastered" && (
                  <span className="text-error">* (bắt buộc khi Đã nắm vững)</span>
                )}
              </label>
              <textarea
                id="card-output-note"
                rows={3}
                value={outputNote}
                onChange={(e) => setOutputNote(e.target.value)}
                maxLength={10000}
                placeholder={OUTPUT_TYPE_META[outputType].placeholder}
                className="mt-1.5 w-full rounded border border-outline-variant bg-surface-low px-3 py-2 text-sm text-on-surface placeholder:text-outline focus:border-outline focus:outline-none"
              />
            </div>

            {card?.column === "mastered" && nextReviewDate && (
              <div
                className="tabular-metric flex items-center justify-between rounded px-3 py-2 text-xs"
                style={PASTEL_STYLES.green.badgeStyle}
              >
                <span>
                  Chu kỳ ôn tập: {card.reviewIntervalDays ?? 30} ngày
                </span>
                <span>Ôn kế tiếp: {formatDateDdMmYyyy(nextReviewDate)}</span>
              </div>
            )}
          </div>

          {error && (
            <p className="rounded border border-error/40 bg-error-container px-3 py-2 text-xs text-on-error-container">
              {error}
            </p>
          )}

          {/* Footer actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-outline-variant pt-4">
            <div>
              {card && onDelete && (
                <>
                  {confirmDelete ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={handleDelete}
                        className="rounded bg-error px-3 py-1.5 text-xs font-semibold text-white cursor-pointer disabled:opacity-40"
                      >
                        Xác nhận xoá
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="text-xs text-on-surface-variant hover:text-on-surface cursor-pointer"
                      >
                        Huỷ
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="inline-flex items-center gap-1 rounded border border-outline-variant px-2.5 py-1.5 text-xs font-medium text-error hover:bg-error-container/30 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Xoá thẻ
                    </button>
                  )}
                </>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded border border-outline-variant px-3.5 py-2 text-xs font-semibold text-on-surface-variant hover:bg-surface-high hover:text-on-surface cursor-pointer"
              >
                Huỷ
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded bg-primary px-4 py-2 text-xs font-semibold text-on-primary transition-opacity duration-120 hover:opacity-90 disabled:opacity-40 cursor-pointer"
              >
                {submitting
                  ? "Đang lưu..."
                  : card
                  ? "Lưu thay đổi"
                  : "Tạo thẻ"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
