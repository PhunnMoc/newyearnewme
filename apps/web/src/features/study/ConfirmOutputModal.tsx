"use client";

import { useState, type FormEvent } from "react";
import { Award, CheckCircle2, Pin, RotateCw, X } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { formatMonthShort } from "@/i18n";
import type {
  StudyCard,
  StudyFolder,
  StudyOutputType,
} from "@/types/domain";
import { OUTPUT_TYPE_META, OUTPUT_TYPES, PASTEL_STYLES } from "./constants";
import type { MasterOutputPayload } from "./useStudyData";

interface ConfirmOutputModalProps {
  card: StudyCard;
  folder?: StudyFolder;
  onConfirm: (payload: MasterOutputPayload) => Promise<void>;
  onCancel: () => void;
}

export function ConfirmOutputModal({
  card,
  folder,
  onConfirm,
  onCancel,
}: ConfirmOutputModalProps) {
  const { locale, t } = useLocale();
  const [outputType, setOutputType] = useState<StudyOutputType>(card.outputType);
  const [outputNote, setOutputNote] = useState(card.outputNote);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pastel = PASTEL_STYLES[folder?.color ?? "blue"];
  const trimmedNote = outputNote.trim();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!trimmedNote) {
      setError(t("confirmOutput.errEmpty"));
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await onConfirm({ outputType, outputNote: trimmedNote });
    } catch (err) {
      setError(err instanceof Error ? err.message : t("confirmOutput.errSave"));
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-output-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="w-full max-w-lg rounded-md border border-outline-variant bg-surface-container p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-on-surface" />
              <h2
                id="confirm-output-title"
                className="font-editorial text-xl font-semibold text-on-surface"
              >
                {t("confirmOutput.title")}
              </h2>
            </div>
            <p className="mt-1 text-xs text-on-surface-variant">
              {t("confirmOutput.subtitlePrefix")}
              <strong>{t("study.col.mastered")}</strong>
              {t("confirmOutput.subtitleSuffix")}
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label={t("common.close")}
            className="rounded p-1 text-on-surface-variant hover:bg-surface-high hover:text-on-surface cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Card preview */}
        <div className="mt-4 rounded border border-outline-variant bg-surface-low p-3">
          <div className="flex items-center gap-2">
            <span
              className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold"
              style={pastel.badgeStyle}
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: pastel.dotHex }}
              />
              {folder?.name ?? t("category.study")}
            </span>
            <span className="text-sm font-semibold text-on-surface truncate">
              {card.title}
            </span>
          </div>
          <div className="mt-2 space-y-1 text-[11px] text-on-surface-variant">
            <p className="flex items-center gap-1.5">
              <RotateCw className="h-3 w-3 shrink-0" />
              <span>
                {t("confirmOutput.reviewAutoPrefix")}
                <strong>{t("confirmOutput.reviewAutoDays")}</strong>
                {t("confirmOutput.reviewAutoSuffix")}
              </span>
            </p>
            {card.pinnedGoalId && card.pinnedMonth && (
              <p className="flex items-center gap-1.5">
                <Pin className="h-3 w-3 shrink-0" />
                <span>
                  {t("confirmOutput.pinAutoPrefix")}
                  {formatMonthShort(locale, card.pinnedMonth)}
                  {t("confirmOutput.pinAutoSuffix")}
                  <strong>{t("goalModal.statusDone")}</strong>.
                </span>
              </p>
            )}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-on-surface">
              {t("studyCard.outputTypeLabel")}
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

          <div>
            <label
              htmlFor="confirm-output-note"
              className="block text-xs font-semibold text-on-surface"
            >
              {t("confirmOutput.noteLabel")}{" "}
              <span className="text-error">*</span>
            </label>
            <textarea
              id="confirm-output-note"
              rows={4}
              value={outputNote}
              onChange={(e) => setOutputNote(e.target.value)}
              maxLength={10000}
              placeholder={t(OUTPUT_TYPE_META[outputType].placeholderKey)}
              className="mt-1.5 w-full rounded border border-outline-variant bg-surface-low px-3 py-2 text-sm text-on-surface placeholder:text-outline focus:border-outline focus:outline-none"
              autoFocus
            />
          </div>

          {error && (
            <p className="rounded border border-error/40 bg-error-container px-3 py-2 text-xs text-on-error-container">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onCancel}
              className="rounded border border-outline-variant px-3.5 py-2 text-xs font-semibold text-on-surface-variant hover:bg-surface-high hover:text-on-surface cursor-pointer"
            >
              {t("confirmOutput.cancelKeep")}
            </button>
            <button
              type="submit"
              disabled={!trimmedNote || submitting}
              className="inline-flex items-center gap-1.5 rounded bg-primary px-4 py-2 text-xs font-semibold text-on-primary transition-opacity duration-120 hover:opacity-90 disabled:opacity-40 cursor-pointer"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {submitting ? t("common.saving") : t("confirmOutput.confirmBtn")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
