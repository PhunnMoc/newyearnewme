"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, Inbox, X } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import type {
  StudyFolder,
  StudyInboxItem,
  StudyOutputType,
} from "@/types/domain";
import {
  ISO_WEEK_REGEX,
  OUTPUT_TYPE_META,
  OUTPUT_TYPES,
  PASTEL_STYLES,
} from "./constants";
import type { ConvertInboxInput } from "./useStudyData";

interface ConvertInboxModalProps {
  item: StudyInboxItem;
  folders: StudyFolder[];
  currentWeekKey?: string;
  onConvert: (itemId: string, input: ConvertInboxInput) => Promise<void>;
  onClose: () => void;
}

export function ConvertInboxModal({
  item,
  folders,
  currentWeekKey,
  onConvert,
  onClose,
}: ConvertInboxModalProps) {
  const { t } = useLocale();
  const [title, setTitle] = useState(item.content.slice(0, 200));
  const [folderId, setFolderId] = useState(folders[0]?.id ?? "");
  const [outputType, setOutputType] = useState<StudyOutputType>("summary");
  const [estimatedMinutes, setEstimatedMinutes] = useState(90);
  const [targetWeekKey, setTargetWeekKey] = useState(currentWeekKey ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError(t("studyCard.errEmptyTitle"));
      return;
    }
    if (!folderId) {
      setError(t("convertInbox.errNoFolder"));
      return;
    }
    const cleanWeek = targetWeekKey.trim();
    if (cleanWeek && !ISO_WEEK_REGEX.test(cleanWeek)) {
      setError(t("studyCard.errInvalidWeek"));
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await onConvert(item.id, {
        title: title.trim(),
        folderId,
        outputType,
        estimatedMinutes,
        targetWeekKey: cleanWeek || undefined,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("convertInbox.errConvert"));
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="convert-inbox-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-md border border-outline-variant bg-surface-container p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Inbox className="h-4 w-4 text-on-surface" />
              <h2
                id="convert-inbox-title"
                className="font-editorial text-xl font-semibold text-on-surface"
              >
                {t("convertInbox.title")}
              </h2>
            </div>
            <p className="mt-1 text-xs text-on-surface-variant">
              {t("convertInbox.subtitlePrefix")}
              <strong>{t("study.col.planned")}</strong>
              {t("convertInbox.subtitleSuffix")}
            </p>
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

        <div className="mt-4 rounded border border-outline-variant bg-surface-low px-3 py-2 text-xs text-on-surface-variant">
          <span className="font-semibold text-on-surface">
            {t("convertInbox.originalContent", {
              source: item.source === "android" ? "Android" : "Web",
            })}
          </span>{" "}
          {item.content}
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="convert-title"
              className="block text-xs font-semibold text-on-surface"
            >
              {t("studyCard.titleLabel")} <span className="text-error">*</span>
            </label>
            <input
              id="convert-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={200}
              className="mt-1.5 w-full rounded border border-outline-variant bg-surface-low px-3 py-2 text-sm text-on-surface focus:border-outline focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface">
              {t("studyCard.folderLabel")} <span className="text-error">*</span>
            </label>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {folders.map((folder) => {
                const active = folderId === folder.id;
                const pastel = PASTEL_STYLES[folder.color];
                return (
                  <button
                    key={folder.id}
                    type="button"
                    onClick={() => setFolderId(folder.id)}
                    className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1.5 text-xs font-medium transition-colors duration-120 cursor-pointer ${
                      active
                        ? "border-primary bg-surface-high text-on-surface"
                        : "border-outline-variant bg-surface-low text-on-surface-variant hover:border-outline"
                    }`}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: pastel.dotHex }}
                    />
                    {folder.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface">
              {t("convertInbox.outputTypeLabel")}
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
                    {t(OUTPUT_TYPE_META[type].labelKey)}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="convert-minutes"
                className="block text-xs font-semibold text-on-surface"
              >
                {t("studyCard.minutesLabel")}
              </label>
              <input
                id="convert-minutes"
                type="number"
                min={0}
                max={100000}
                step={15}
                value={estimatedMinutes}
                onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
                className="tabular-metric mt-1.5 w-full rounded border border-outline-variant bg-surface-low px-3 py-2 text-sm text-on-surface focus:border-outline focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="convert-week"
                className="block text-xs font-semibold text-on-surface"
              >
                {t("convertInbox.weekOptional")}
              </label>
              <input
                id="convert-week"
                type="text"
                value={targetWeekKey}
                onChange={(e) => setTargetWeekKey(e.target.value)}
                placeholder="2026-W23"
                className="tabular-metric mt-1.5 w-full rounded border border-outline-variant bg-surface-low px-3 py-2 text-sm text-on-surface placeholder:text-outline focus:border-outline focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <p className="rounded border border-error/40 bg-error-container px-3 py-2 text-xs text-on-error-container">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded border border-outline-variant px-3.5 py-2 text-xs font-semibold text-on-surface-variant hover:bg-surface-high hover:text-on-surface cursor-pointer"
            >
              {t("common.cancel")}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded bg-primary px-4 py-2 text-xs font-semibold text-on-primary transition-opacity duration-120 hover:opacity-90 disabled:opacity-40 cursor-pointer"
            >
              {submitting ? t("convertInbox.creating") : t("convertInbox.submit")}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
