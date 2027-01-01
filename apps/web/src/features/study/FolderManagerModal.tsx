"use client";

import { useState, type FormEvent } from "react";
import { Check, FolderPlus, Pencil, Trash2, X } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import type { PastelColor, StudyCard, StudyFolder } from "@/types/domain";
import { PASTEL_COLORS, PASTEL_STYLES } from "./constants";

interface FolderManagerModalProps {
  folders: StudyFolder[];
  cards: StudyCard[];
  onCreateFolder: (name: string, color: PastelColor) => Promise<StudyFolder>;
  onUpdateFolder: (
    folderId: string,
    name: string,
    color: PastelColor
  ) => Promise<void>;
  onDeleteFolder: (folderId: string) => Promise<void>;
  onClose: () => void;
}

export function FolderManagerModal({
  folders,
  cards,
  onCreateFolder,
  onUpdateFolder,
  onDeleteFolder,
  onClose,
}: FolderManagerModalProps) {
  const { t } = useLocale();
  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState<PastelColor>("blue");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editColor, setEditColor] = useState<PastelColor>("blue");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const countByFolder = new Map<string, number>();
  for (const c of cards) {
    countByFolder.set(c.folderId, (countByFolder.get(c.folderId) ?? 0) + 1);
  }

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) {
      setError(t("folderModal.errEmpty"));
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await onCreateFolder(newName.trim(), newColor);
      setNewName("");
    } catch (err) {
      setError(err instanceof Error ? err.message : t("folderModal.errCreate"));
    } finally {
      setBusy(false);
    }
  };

  const startEdit = (folder: StudyFolder) => {
    setEditingId(folder.id);
    setEditName(folder.name);
    setEditColor(folder.color);
    setError(null);
  };

  const handleSaveEdit = async (folderId: string) => {
    if (!editName.trim()) {
      setError(t("folderModal.errEmptyEdit"));
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await onUpdateFolder(folderId, editName.trim(), editColor);
      setEditingId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("folderModal.errUpdate"));
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (folderId: string) => {
    setError(null);
    setBusy(true);
    try {
      await onDeleteFolder(folderId);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("folderModal.errDelete"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="folder-manager-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-md border border-outline-variant bg-surface-container p-6">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FolderPlus className="h-4 w-4 text-on-surface" />
            <h2
              id="folder-manager-title"
              className="font-editorial text-xl font-semibold text-on-surface"
            >
              {t("folderModal.title")}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("common.close")}
            className="rounded p-1 text-on-surface-variant hover:bg-surface-high hover:text-on-surface cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Create new folder form */}
        <form
          onSubmit={handleCreate}
          className="mt-4 rounded border border-outline-variant bg-surface-low p-3.5 space-y-3"
        >
          <p className="text-xs font-semibold text-on-surface">
            {t("folderModal.addNew")}
          </p>
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            maxLength={100}
            placeholder={t("folderModal.placeholder")}
            className="w-full rounded border border-outline-variant bg-surface-container px-2.5 py-1.5 text-xs text-on-surface placeholder:text-outline focus:border-outline focus:outline-none"
          />
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {PASTEL_COLORS.map((color) => {
                const active = newColor === color;
                const style = PASTEL_STYLES[color];
                const colorLabel = t(style.labelKey);
                return (
                  <button
                    key={color}
                    type="button"
                    title={colorLabel}
                    aria-label={colorLabel}
                    onClick={() => setNewColor(color)}
                    className={`h-6 w-6 rounded-full border-2 transition-transform cursor-pointer ${
                      active
                        ? "border-primary scale-110"
                        : "border-transparent opacity-75 hover:opacity-100"
                    }`}
                    style={{ backgroundColor: style.dotHex }}
                  />
                );
              })}
            </div>
            <button
              type="submit"
              disabled={!newName.trim() || busy}
              className="rounded bg-primary px-3 py-1.5 text-xs font-semibold text-on-primary transition-opacity duration-120 hover:opacity-90 disabled:opacity-40 cursor-pointer"
            >
              {t("folderModal.createBtn")}
            </button>
          </div>
        </form>

        {/* Existing folders list */}
        <div className="mt-4 space-y-2 max-h-64 overflow-y-auto">
          {folders.map((folder) => {
            const cardCount = countByFolder.get(folder.id) ?? 0;
            const isEditing = editingId === folder.id;
            const pastel = PASTEL_STYLES[folder.color];

            if (isEditing) {
              return (
                <div
                  key={folder.id}
                  className="rounded border border-outline bg-surface-low p-2.5 space-y-2"
                >
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    maxLength={100}
                    className="w-full rounded border border-outline-variant bg-surface-container px-2 py-1 text-xs text-on-surface focus:border-outline focus:outline-none"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {PASTEL_COLORS.map((color) => (
                        <button
                          key={color}
                          type="button"
                          title={t(PASTEL_STYLES[color].labelKey)}
                          aria-label={t(PASTEL_STYLES[color].labelKey)}
                          onClick={() => setEditColor(color)}
                          className={`h-5 w-5 rounded-full border-2 cursor-pointer ${
                            editColor === color
                              ? "border-primary scale-110"
                              : "border-transparent opacity-75"
                          }`}
                          style={{
                            backgroundColor: PASTEL_STYLES[color].dotHex,
                          }}
                        />
                      ))}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded px-2 py-1 text-[11px] text-on-surface-variant hover:bg-surface-high cursor-pointer"
                      >
                        {t("common.cancel")}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleSaveEdit(folder.id)}
                        className="inline-flex items-center gap-1 rounded bg-primary px-2 py-1 text-[11px] font-semibold text-on-primary cursor-pointer"
                      >
                        <Check className="h-3 w-3" />
                        {t("common.save")}
                      </button>
                    </div>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={folder.id}
                className="flex items-center justify-between gap-2 rounded border border-outline-variant bg-surface-low px-3 py-2"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: pastel.dotHex }}
                  />
                  <span className="truncate text-xs font-semibold text-on-surface">
                    {folder.name}
                  </span>
                  <span className="tabular-metric text-[11px] text-outline">
                    ({cardCount})
                  </span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => startEdit(folder)}
                    title={t("folderModal.editTitle")}
                    className="rounded p-1 text-on-surface-variant hover:bg-surface-high hover:text-on-surface cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={busy || cardCount > 0 || folders.length <= 1}
                    onClick={() => handleDelete(folder.id)}
                    title={
                      cardCount > 0
                        ? t("folderModal.deleteHasCards")
                        : folders.length <= 1
                        ? t("folderModal.deleteLast")
                        : t("folderModal.deleteTitle")
                    }
                    className="rounded p-1 text-on-surface-variant hover:bg-surface-high hover:text-error disabled:opacity-35 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {error && (
          <p className="mt-3 rounded border border-error/40 bg-error-container px-3 py-2 text-xs text-on-error-container">
            {error}
          </p>
        )}

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-outline-variant px-3.5 py-1.5 text-xs font-semibold text-on-surface hover:bg-surface-high cursor-pointer"
          >
            {t("common.done")}
          </button>
        </div>
      </div>
    </div>
  );
}
