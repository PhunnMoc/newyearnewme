"use client";

import { useEffect, useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";

interface AddBucketModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (
    name: string,
    currentMillion: number,
    targetMillion: number
  ) => void;
}

export function AddBucketModal({
  open,
  onClose,
  onCreate,
}: AddBucketModalProps) {
  const { t } = useLocale();
  const [name, setName] = useState("");
  const [currentInput, setCurrentInput] = useState("0");
  const [targetInput, setTargetInput] = useState("50");

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    const currentVal = Number(currentInput || "0");
    const targetVal = Number(targetInput || "50");
    onCreate(
      trimmed,
      Number.isFinite(currentVal) ? Math.max(0, currentVal) : 0,
      Number.isFinite(targetVal) ? Math.max(1, targetVal) : 50
    );
    setName("");
    setCurrentInput("0");
    setTargetInput("50");
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-goal-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-lg border border-outline-variant bg-surface-low text-on-surface"
        onClick={(e) => e.stopPropagation()}
      >
        <form onSubmit={handleSubmit} className="flex flex-col gap-4 p-6">
          <div className="flex items-center justify-between border-b border-outline-variant pb-3">
            <h3
              id="add-goal-modal-title"
              className="font-editorial text-lg font-semibold text-on-surface"
            >
              {t("bucketModal.title")}
            </h3>
            <button
              type="button"
              onClick={onClose}
              aria-label={t("common.close")}
              className="rounded p-1 text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="goal-name-input"
              className="text-xs font-medium text-on-surface-variant"
            >
              {t("bucketModal.nameLabel")}
            </label>
            <input
              id="goal-name-input"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t("bucketModal.namePlaceholder")}
              required
              autoFocus
              className="w-full rounded border border-outline-variant bg-surface-lowest px-3 py-2 text-sm text-on-surface placeholder:text-outline focus:border-primary focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="goal-current-input"
                className="text-xs font-medium text-on-surface-variant"
              >
                {t("bucketModal.currentLabel")}
              </label>
              <input
                id="goal-current-input"
                type="number"
                step="0.5"
                min="0"
                value={currentInput}
                onChange={(e) => setCurrentInput(e.target.value)}
                required
                className="tabular-metric w-full rounded border border-outline-variant bg-surface-lowest px-3 py-2 text-sm text-on-surface focus:border-primary focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="goal-target-input"
                className="text-xs font-medium text-on-surface-variant"
              >
                {t("bucketModal.targetLabel")}
              </label>
              <input
                id="goal-target-input"
                type="number"
                step="1"
                min="1"
                value={targetInput}
                onChange={(e) => setTargetInput(e.target.value)}
                required
                className="tabular-metric w-full rounded border border-outline-variant bg-surface-lowest px-3 py-2 text-sm text-on-surface focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded border border-outline-variant bg-surface-container px-4 py-2 text-xs font-semibold text-on-surface transition-colors hover:bg-surface-high cursor-pointer"
            >
              {t("common.cancel")}
            </button>
            <button
              type="submit"
              disabled={!name.trim()}
              className="rounded bg-primary px-4 py-2 text-xs font-semibold text-on-primary transition-opacity hover:opacity-90 cursor-pointer disabled:opacity-45"
            >
              {t("saving.createBucket")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
