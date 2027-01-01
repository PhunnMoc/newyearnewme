"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  AlertCircle,
  Calendar,
  Check,
  Languages,
  Layers,
  Minus,
  Moon,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Scale,
  Smartphone,
  Sun,
  Trash2,
  Trophy,
  Wallet,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useLocale } from "@/contexts/LocaleContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useYear } from "@/contexts/YearContext";
import {
  formatMonthName,
  formatMonthShort,
  type Locale,
  type TranslationKey,
} from "@/i18n";
import { subscribeLocal, writeLocal } from "@/lib/data/storage";
import { calculateFixedExpensesTotal } from "@/lib/domain";
import type {
  FixedExpenseItem,
  SavingRankThresholds,
  TimestampLike,
  UserSettings,
} from "@/types/domain";
import {
  formatCompactVnd,
  formatVnd,
  useUserSettings,
  validateSavingRanks,
  validateUserSettings,
} from "./useUserSettings";

const REMINDER_PREFS_KEY = "chronicle_v1_reminder_prefs";

interface ReminderPrefs {
  spacedReviewReminder: boolean;
  dailyAndroidCheckIn: boolean;
  autoCalcNetSaving: boolean;
}

const DEFAULT_REMINDER_PREFS: ReminderPrefs = {
  spacedReviewReminder: true,
  dailyAndroidCheckIn: true,
  autoCalcNetSaving: true,
};

let cachedReminderRaw: string | null = null;
let cachedReminderValue: ReminderPrefs = DEFAULT_REMINDER_PREFS;

function subscribeReminderPrefs(onStoreChange: () => void): () => void {
  return subscribeLocal(REMINDER_PREFS_KEY, onStoreChange);
}

function getLocalReminderPrefs(): ReminderPrefs {
  if (typeof window === "undefined") return DEFAULT_REMINDER_PREFS;
  try {
    const raw = window.localStorage.getItem(REMINDER_PREFS_KEY);
    if (raw === null) {
      cachedReminderRaw = null;
      cachedReminderValue = DEFAULT_REMINDER_PREFS;
      return cachedReminderValue;
    }
    if (raw === cachedReminderRaw) {
      return cachedReminderValue;
    }
    const parsed = JSON.parse(raw) as Partial<ReminderPrefs>;
    cachedReminderRaw = raw;
    cachedReminderValue = {
      spacedReviewReminder:
        typeof parsed.spacedReviewReminder === "boolean"
          ? parsed.spacedReviewReminder
          : true,
      dailyAndroidCheckIn:
        typeof parsed.dailyAndroidCheckIn === "boolean"
          ? parsed.dailyAndroidCheckIn
          : true,
      autoCalcNetSaving:
        typeof parsed.autoCalcNetSaving === "boolean"
          ? parsed.autoCalcNetSaving
          : true,
    };
    return cachedReminderValue;
  } catch {
    return DEFAULT_REMINDER_PREFS;
  }
}

function getServerReminderPrefs(): ReminderPrefs {
  return DEFAULT_REMINDER_PREFS;
}

const RANK_FIELDS: Array<{
  key: keyof SavingRankThresholds;
  labelKey: TranslationKey;
  subtitleKey: TranslationKey;
  dotClass: string;
}> = [
  {
    key: "bronze",
    labelKey: "saving.rank.bronze",
    subtitleKey: "saving.rank.bronzeSub",
    dotClass: "bg-rank-bronze",
  },
  {
    key: "silver",
    labelKey: "saving.rank.silver",
    subtitleKey: "saving.rank.silverSub",
    dotClass: "bg-rank-silver",
  },
  {
    key: "gold",
    labelKey: "saving.rank.gold",
    subtitleKey: "saving.rank.goldSub",
    dotClass: "bg-rank-gold",
  },
  {
    key: "diamond",
    labelKey: "saving.rank.diamond",
    subtitleKey: "saving.rank.diamondSub",
    dotClass: "bg-rank-diamond",
  },
];

function formatTimestampLabel(
  ts: TimestampLike | undefined,
  intlLocale: string
): string | null {
  if (!ts) return null;
  let date: Date | null = null;
  if (ts instanceof Date) {
    date = ts;
  } else if (typeof ts === "object" && "toDate" in ts) {
    date = ts.toDate();
  } else if (typeof ts === "string" || typeof ts === "number") {
    const parsed = new Date(ts);
    if (!Number.isNaN(parsed.getTime())) date = parsed;
  }
  if (!date) return null;
  return new Intl.DateTimeFormat(intlLocale, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function getInitials(name: string | null | undefined, email: string | null | undefined): string {
  const source = (name || email || "CH").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function SettingsView() {
  const { user, configured, signInWithGoogle, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { locale, intlLocale, setLocale, t } = useLocale();
  const { year, setYear } = useYear();
  const { settings, loading, saving, error, isPreviewMode, saveSettings } =
    useUserSettings();

  const reminderPrefs = useSyncExternalStore(
    subscribeReminderPrefs,
    getLocalReminderPrefs,
    getServerReminderPrefs
  );

  const [draft, setDraft] = useState<UserSettings | null>(null);
  const [newExpenseName, setNewExpenseName] = useState("");
  const [newExpenseAmount, setNewExpenseAmount] = useState("");
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState(false);
  const [syncedJustNow, setSyncedJustNow] = useState(false);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const triggerSavedBadge = useCallback(() => {
    setSavedToast(true);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setSavedToast(false);
    }, 3200);
  }, []);

  const form = draft ?? settings;
  const isDirty = draft !== null;

  const fixedExpensesTotal = calculateFixedExpensesTotal(form.fixedExpenses);
  const rankError = validateSavingRanks(form.savingRanks, locale);
  const formError = validateUserSettings(form, locale);

  const updateForm = (updater: (prev: UserSettings) => UserSettings) => {
    setSubmitError(null);
    setSavedToast(false);
    setDraft((prev) => updater(prev ?? settings));
  };

  const handleToggleReminder = (key: keyof ReminderPrefs) => {
    const next: ReminderPrefs = {
      ...reminderPrefs,
      [key]: !reminderPrefs[key],
    };
    writeLocal(REMINDER_PREFS_KEY, next);
    triggerSavedBadge();
  };

  const handleSelectTheme = (targetTheme: "dark" | "light") => {
    if (theme !== targetTheme) {
      toggleTheme();
      triggerSavedBadge();
    }
  };

  const handleSelectLocale = (targetLocale: Locale) => {
    if (locale !== targetLocale) {
      setLocale(targetLocale);
      triggerSavedBadge();
    }
  };

  const handleDefaultYearChange = (raw: string) => {
    const parsed = Number(raw);
    if (Number.isInteger(parsed) && parsed >= 2000 && parsed <= 2100) {
      setYear(parsed);
      triggerSavedBadge();
    }
  };

  const handleSyncNow = () => {
    setSyncedJustNow(true);
    triggerSavedBadge();
  };

  const handleAddFixedExpense = () => {
    const trimmedName = newExpenseName.trim();
    const numericAmount = Number(newExpenseAmount || "0");
    if (!trimmedName) return;
    if (!Number.isFinite(numericAmount) || numericAmount < 0) return;

    const newItem: FixedExpenseItem = {
      id: `fe-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmedName,
      amount: Math.round(numericAmount),
    };

    updateForm((prev) => ({
      ...prev,
      fixedExpenses: [...prev.fixedExpenses, newItem],
    }));
    setNewExpenseName("");
    setNewExpenseAmount("");
  };

  const handleUpdateExpense = (
    id: string,
    patch: Partial<Pick<FixedExpenseItem, "name" | "amount">>
  ) => {
    updateForm((prev) => ({
      ...prev,
      fixedExpenses: prev.fixedExpenses.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    }));
  };

  const handleDeleteExpense = (id: string) => {
    updateForm((prev) => ({
      ...prev,
      fixedExpenses: prev.fixedExpenses.filter((item) => item.id !== id),
    }));
  };

  const handleRankChange = (
    key: keyof SavingRankThresholds,
    rawValue: string
  ) => {
    const parsed = rawValue === "" ? 0 : Number(rawValue);
    updateForm((prev) => ({
      ...prev,
      savingRanks: {
        ...prev.savingRanks,
        [key]: Number.isFinite(parsed) ? parsed : 0,
      },
    }));
  };

  const handleWeightChange = (
    key: keyof UserSettings["weightGoal"],
    rawValue: string
  ) => {
    const parsed = Number(rawValue);
    updateForm((prev) => ({
      ...prev,
      weightGoal: {
        ...prev.weightGoal,
        [key]: Number.isFinite(parsed) ? parsed : 0,
      },
    }));
  };

  const handleWipChange = (nextVal: number) => {
    const clamped = Math.max(1, Math.min(50, Math.round(nextVal)));
    updateForm((prev) => ({
      ...prev,
      studyWipLimit: clamped,
    }));
  };

  const handleDiscard = () => {
    setDraft(null);
    setSubmitError(null);
  };

  const handleSave = async () => {
    const err = validateUserSettings(form, locale);
    if (err) {
      setSubmitError(err);
      return;
    }
    setSubmitError(null);
    const result = await saveSettings(form);
    if (!result.ok) {
      setSubmitError(result.error ?? t("settings.errSave"));
      return;
    }
    setDraft(null);
    triggerSavedBadge();
  };

  const weightDelta = Number(
    (form.weightGoal.targetKg - form.weightGoal.startKg).toFixed(1)
  );
  const lastSyncedLabel = syncedJustNow
    ? t("common.justNow")
    : (formatTimestampLabel(form.googleCalendar?.lastSyncedAt, intlLocale) ??
      t("common.justNow"));
  const accountInitials = getInitials(user?.displayName, user?.email);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl space-y-6 pb-12">
        <div className="h-12 w-64 rounded bg-surface-container" />
        <div className="h-44 rounded-lg border border-outline-variant bg-surface-low" />
        <div className="h-44 rounded-lg border border-outline-variant bg-surface-low" />
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 pb-12">
      {/* Header */}
      <header className="flex flex-col justify-between gap-4 border-b border-outline-variant pb-6 md:flex-row md:items-end">
        <div className="flex flex-col gap-1.5">
          <h1 className="font-editorial text-balance text-[28px] font-semibold leading-tight tracking-tight text-on-surface md:text-[40px]">
            {t("settings.title")}
          </h1>
          <p className="text-pretty text-sm text-on-surface-variant">
            {t("settings.subtitle")}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {savedToast && (
            <span
              role="status"
              className="tabular-metric inline-flex items-center gap-1.5 rounded-full bg-[var(--pastel-green-bg)] px-3 py-1 text-xs font-medium text-[var(--pastel-green-fg)]"
            >
              <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {t("common.savedChanges")}
            </span>
          )}
          {isDirty && (
            <button
              type="button"
              onClick={handleDiscard}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded border border-outline-variant bg-surface-low px-3 py-2 text-xs font-semibold text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface cursor-pointer disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              {t("common.undo")}
            </button>
          )}
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || Boolean(formError)}
            className="inline-flex items-center gap-1.5 rounded bg-primary px-4 py-2 text-xs font-semibold text-on-primary transition-opacity hover:opacity-90 cursor-pointer disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            {saving ? t("common.saving") : t("settings.saveSettings")}
          </button>
        </div>
      </header>

      {(error || submitError) && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-error/40 bg-error-container px-4 py-3 text-sm text-on-error-container"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{submitError ?? error}</span>
        </div>
      )}

      {/* Section 1: Google Account & Sync */}
      <section
        aria-label={t("settings.googleSectionAria")}
        className="flex flex-col gap-4 rounded-lg border border-outline-variant bg-surface-low p-6"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-editorial text-lg font-semibold text-on-surface">
            {t("settings.googleSectionTitle")}
          </h2>
          <span
            className={`tabular-metric inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-medium ${
              configured && user
                ? "bg-[var(--pastel-green-bg)] text-[var(--pastel-green-fg)]"
                : "bg-surface-high text-on-surface-variant"
            }`}
          >
            {configured && user
              ? t("settings.linked")
              : t("settings.localPreviewBadge")}
          </span>
        </div>

        <div className="flex flex-col justify-between gap-4 rounded border border-outline-variant bg-surface-lowest p-4 sm:flex-row sm:items-center">
          <div className="flex min-w-0 items-center gap-3.5">
            <span className="tabular-metric inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-on-primary">
              {accountInitials}
            </span>
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-sm font-semibold text-on-surface">
                {configured && user
                  ? (user.displayName ?? t("settings.googleUserFallback"))
                  : t("settings.localPreviewTitle")}
              </span>
              <span className="tabular-metric truncate text-xs text-on-surface-variant">
                {configured && user
                  ? (user.email ?? "Firebase Auth")
                  : t("settings.localPreviewDesc")}
              </span>
            </div>
          </div>

          {configured ? (
            <button
              type="button"
              onClick={signInWithGoogle}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded border border-outline-variant bg-surface-container px-4 py-2 text-xs font-semibold text-on-surface transition-colors hover:bg-surface-high cursor-pointer"
            >
              {user ? t("settings.switchGoogle") : t("settings.signInGoogle")}
            </button>
          ) : (
            <span className="tabular-metric shrink-0 rounded border border-outline-variant bg-surface-container px-3 py-1.5 text-xs text-on-surface-variant">
              {t("common.offlineMode")}
            </span>
          )}
        </div>

        <div className="flex flex-col justify-between gap-2 pt-1 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2 text-xs text-on-surface-variant">
            <Smartphone
              className="h-4 w-4 shrink-0 text-cat-health"
              aria-hidden="true"
            />
            <span>
              {isPreviewMode
                ? t("settings.syncDeviceLocal", { time: lastSyncedLabel })
                : t("settings.syncDeviceAndroid", { time: lastSyncedLabel })}
            </span>
          </div>
          <button
            type="button"
            onClick={handleSyncNow}
            className="inline-flex items-center gap-1.5 self-start rounded border border-outline-variant bg-surface-lowest px-3 py-1.5 text-xs font-semibold text-on-surface transition-colors hover:bg-surface-container cursor-pointer sm:self-auto"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            {t("settings.syncNow")}
          </button>
        </div>
      </section>

      {/* Section 2: Appearance, Language & Default Year */}
      <section
        aria-label={t("settings.appearanceAria")}
        className="flex flex-col gap-4 rounded-lg border border-outline-variant bg-surface-low p-6"
      >
        <h2 className="font-editorial text-lg font-semibold text-on-surface">
          {t("settings.appearanceTitle")}
        </h2>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-on-surface-variant">
              {t("settings.displayMode")}
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleSelectTheme("dark")}
                aria-pressed={theme === "dark"}
                className={`flex min-h-10 items-center justify-center gap-2 rounded border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  theme === "dark"
                    ? "border-primary bg-surface-container text-on-surface"
                    : "border-outline-variant bg-surface-lowest text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
                }`}
              >
                <Moon className="h-4 w-4" aria-hidden="true" />
                <span>{t("settings.themeDark")}</span>
              </button>
              <button
                type="button"
                onClick={() => handleSelectTheme("light")}
                aria-pressed={theme === "light"}
                className={`flex min-h-10 items-center justify-center gap-2 rounded border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  theme === "light"
                    ? "border-primary bg-surface-container text-on-surface"
                    : "border-outline-variant bg-surface-lowest text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
                }`}
              >
                <Sun className="h-4 w-4" aria-hidden="true" />
                <span>{t("settings.themeLight")}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-on-surface-variant">
              <Languages className="h-3.5 w-3.5" aria-hidden="true" />
              {t("settings.languageLabel")}
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleSelectLocale("en")}
                aria-pressed={locale === "en"}
                className={`flex min-h-10 items-center justify-center gap-1.5 rounded border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  locale === "en"
                    ? "border-primary bg-surface-container text-on-surface"
                    : "border-outline-variant bg-surface-lowest text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
                }`}
              >
                <span>{t("settings.languageEn")}</span>
              </button>
              <button
                type="button"
                onClick={() => handleSelectLocale("vi")}
                aria-pressed={locale === "vi"}
                className={`flex min-h-10 items-center justify-center gap-1.5 rounded border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  locale === "vi"
                    ? "border-primary bg-surface-container text-on-surface"
                    : "border-outline-variant bg-surface-lowest text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
                }`}
              >
                <span>{t("settings.languageVi")}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="default-year-input"
              className="text-xs font-medium text-on-surface-variant"
            >
              {t("settings.defaultYearLabel")}
            </label>
            <input
              id="default-year-input"
              type="number"
              min={2000}
              max={2100}
              value={year}
              onChange={(e) => handleDefaultYearChange(e.target.value)}
              className="tabular-metric min-h-10 rounded border border-outline-variant bg-surface-lowest px-3 py-1.5 text-sm text-on-surface focus:border-primary focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Section 3: Reminders & Rules */}
      <section
        aria-label={t("settings.remindersAria")}
        className="flex flex-col gap-4 rounded-lg border border-outline-variant bg-surface-low p-6"
      >
        <h2 className="font-editorial text-lg font-semibold text-on-surface">
          {t("settings.remindersTitle")}
        </h2>

        <div className="flex flex-col gap-2.5">
          <label className="flex cursor-pointer items-center justify-between gap-4 rounded border border-outline-variant bg-surface-lowest p-3.5 transition-colors hover:bg-surface-container/50">
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-semibold text-on-surface">
                {t("settings.remReviewTitle")}
              </span>
              <span className="text-xs text-on-surface-variant">
                {t("settings.remReviewDesc")}
              </span>
            </div>
            <input
              type="checkbox"
              checked={reminderPrefs.spacedReviewReminder}
              onChange={() => handleToggleReminder("spacedReviewReminder")}
              className="h-4 w-4 shrink-0 rounded border-outline accent-primary cursor-pointer"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between gap-4 rounded border border-outline-variant bg-surface-lowest p-3.5 transition-colors hover:bg-surface-container/50">
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-semibold text-on-surface">
                {t("settings.remAndroidTitle")}
              </span>
              <span className="text-xs text-on-surface-variant">
                {t("settings.remAndroidDesc")}
              </span>
            </div>
            <input
              type="checkbox"
              checked={reminderPrefs.dailyAndroidCheckIn}
              onChange={() => handleToggleReminder("dailyAndroidCheckIn")}
              className="h-4 w-4 shrink-0 rounded border-outline accent-primary cursor-pointer"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between gap-4 rounded border border-outline-variant bg-surface-lowest p-3.5 transition-colors hover:bg-surface-container/50">
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-semibold text-on-surface">
                {t("settings.remNetSavingTitle")}
              </span>
              <span className="text-xs text-on-surface-variant">
                {t("settings.remNetSavingDesc")}
              </span>
            </div>
            <input
              type="checkbox"
              checked={reminderPrefs.autoCalcNetSaving}
              onChange={() => handleToggleReminder("autoCalcNetSaving")}
              className="h-4 w-4 shrink-0 rounded border-outline accent-primary cursor-pointer"
            />
          </label>
        </div>
      </section>

      {/* Section 4: Default Fixed Expenses (Firestore-backed) */}
      <section className="flex flex-col gap-4 rounded-lg border border-outline-variant bg-surface-low p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-outline-variant pb-4">
          <div className="flex items-start gap-2.5">
            <Wallet
              className="mt-0.5 h-4 w-4 shrink-0 text-on-surface-variant"
              aria-hidden="true"
            />
            <div>
              <h2 className="font-editorial text-lg font-semibold text-on-surface">
                {t("settings.fixedTitle")}
              </h2>
              <p className="mt-0.5 text-xs text-on-surface-variant">
                {t("settings.fixedDesc")}
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-[11px] uppercase tracking-wider text-outline">
              {t("settings.fixedTotal", { count: form.fixedExpenses.length })}
            </p>
            <p className="tabular-metric text-base font-semibold text-on-surface">
              {formatVnd(fixedExpensesTotal)}
            </p>
          </div>
        </div>

        <div className="space-y-2.5">
          {form.fixedExpenses.length === 0 ? (
            <p className="rounded border border-dashed border-outline-variant bg-surface-lowest px-4 py-4 text-center text-xs text-outline">
              {t("settings.fixedEmpty")}
            </p>
          ) : (
            form.fixedExpenses.map((item) => (
              <div
                key={item.id}
                className="grid grid-cols-1 gap-2 rounded border border-outline-variant bg-surface-lowest p-2.5 sm:grid-cols-[1fr_190px_auto] sm:items-center"
              >
                <input
                  type="text"
                  aria-label={t("checkIn.expenseNameAria")}
                  value={item.name}
                  onChange={(e) =>
                    handleUpdateExpense(item.id, { name: e.target.value })
                  }
                  placeholder={t("settings.fixedNamePlaceholder")}
                  className="w-full rounded border border-outline-variant bg-surface-low px-3 py-1.5 text-sm text-on-surface placeholder:text-outline focus:border-primary focus:outline-none"
                />
                <div className="relative">
                  <input
                    type="number"
                    min={0}
                    step={100000}
                    aria-label={t("checkIn.expenseAmountAria", {
                      name: item.name,
                    })}
                    value={item.amount}
                    onChange={(e) => {
                      const val =
                        e.target.value === "" ? 0 : Number(e.target.value);
                      handleUpdateExpense(item.id, {
                        amount: Number.isFinite(val) ? val : 0,
                      });
                    }}
                    className="tabular-metric w-full rounded border border-outline-variant bg-surface-low py-1.5 pl-3 pr-8 text-right text-sm text-on-surface focus:border-primary focus:outline-none"
                  />
                  <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-outline">
                    ₫
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 sm:justify-end">
                  <span className="tabular-metric text-xs text-outline sm:hidden">
                    {formatVnd(item.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDeleteExpense(item.id)}
                    aria-label={t("saving.deleteItemAria", { name: item.name })}
                    title={t("settings.fixedDeleteTitle")}
                    className="inline-flex h-8 w-8 items-center justify-center rounded border border-outline-variant bg-surface-low text-on-surface-variant transition-colors hover:border-error/60 hover:text-error cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))
          )}

          {/* Add new fixed expense row */}
          <div className="grid grid-cols-1 gap-2 rounded border border-outline-variant bg-surface-container/60 p-2.5 sm:grid-cols-[1fr_190px_auto] sm:items-center">
            <input
              type="text"
              value={newExpenseName}
              onChange={(e) => setNewExpenseName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddFixedExpense();
                }
              }}
              placeholder={t("settings.fixedAddPlaceholder")}
              className="w-full rounded border border-outline-variant bg-surface-lowest px-3 py-1.5 text-sm text-on-surface placeholder:text-outline focus:border-primary focus:outline-none"
            />
            <div className="relative">
              <input
                type="number"
                min={0}
                step={100000}
                value={newExpenseAmount}
                onChange={(e) => setNewExpenseAmount(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddFixedExpense();
                  }
                }}
                placeholder={t("checkIn.amountPlaceholder")}
                className="tabular-metric w-full rounded border border-outline-variant bg-surface-lowest py-1.5 pl-3 pr-8 text-right text-sm text-on-surface placeholder:text-outline focus:border-primary focus:outline-none"
              />
              <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-outline">
                ₫
              </span>
            </div>
            <button
              type="button"
              onClick={handleAddFixedExpense}
              disabled={
                !newExpenseName.trim() || form.fixedExpenses.length >= 100
              }
              className="inline-flex items-center justify-center gap-1.5 rounded border border-outline-variant bg-surface-lowest px-3 py-1.5 text-xs font-semibold text-on-surface transition-colors hover:bg-surface-high cursor-pointer disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              {t("common.add")}
            </button>
          </div>
        </div>
      </section>

      {/* Section 5: 4 Saving Rank Thresholds */}
      <section className="flex flex-col gap-4 rounded-lg border border-outline-variant bg-surface-low p-6">
        <div className="flex items-start gap-2.5 border-b border-outline-variant pb-4">
          <Trophy
            className="mt-0.5 h-4 w-4 shrink-0 text-on-surface-variant"
            aria-hidden="true"
          />
          <div>
            <h2 className="font-editorial text-lg font-semibold text-on-surface">
              {t("settings.ranksTitle")}
            </h2>
            <p className="mt-0.5 text-xs text-on-surface-variant">
              {t("settings.ranksDesc")}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {RANK_FIELDS.map(({ key, labelKey, subtitleKey, dotClass }) => {
            const value = form.savingRanks[key];
            const label = t(labelKey);
            return (
              <div
                key={key}
                className="rounded border border-outline-variant bg-surface-lowest p-3.5"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-on-surface">
                    <span className={`h-2.5 w-2.5 rounded-full ${dotClass}`} />
                    {label}
                  </span>
                  <span className="tabular-metric text-[11px] text-outline">
                    {formatCompactVnd(value)}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-on-surface-variant">
                  {t(subtitleKey)}
                </p>
                <div className="relative mt-2.5">
                  <input
                    type="number"
                    min={0}
                    step={500000}
                    aria-label={label}
                    value={value}
                    onChange={(e) => handleRankChange(key, e.target.value)}
                    className={`tabular-metric w-full rounded border bg-surface-low py-1.5 pl-3 pr-7 text-right text-xs text-on-surface focus:outline-none ${
                      rankError
                        ? "border-error focus:border-error"
                        : "border-outline-variant focus:border-primary"
                    }`}
                  />
                  <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[11px] text-outline">
                    ₫
                  </span>
                </div>
                <p className="tabular-metric mt-1.5 text-right text-[11px] text-outline">
                  {formatVnd(value)}
                </p>
              </div>
            );
          })}
        </div>

        {rankError && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded border border-error/40 bg-error-container px-3 py-2 text-xs text-on-error-container"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{rankError}</span>
          </div>
        )}
      </section>

      {/* Section 6: Weight Goal & Study WIP Limit */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Weight Goal */}
        <section className="flex flex-col gap-4 rounded-lg border border-outline-variant bg-surface-low p-6">
          <div className="flex items-start gap-2.5 border-b border-outline-variant pb-3.5">
            <Scale
              className="mt-0.5 h-4 w-4 shrink-0 text-on-surface-variant"
              aria-hidden="true"
            />
            <div>
              <h2 className="font-editorial text-lg font-semibold text-on-surface">
                {t("settings.weightTitle")}
              </h2>
              <p className="mt-0.5 text-xs text-on-surface-variant">
                {t("settings.weightDesc")}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-on-surface-variant">
                {t("settings.weightStartLabel")}
              </span>
              <input
                type="number"
                min={1}
                max={500}
                step={0.1}
                value={form.weightGoal.startKg}
                onChange={(e) => handleWeightChange("startKg", e.target.value)}
                className="tabular-metric w-full rounded border border-outline-variant bg-surface-lowest px-3 py-1.5 text-sm text-on-surface focus:border-primary focus:outline-none"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-on-surface-variant">
                {t("settings.weightTargetLabel")}
              </span>
              <input
                type="number"
                min={1}
                max={500}
                step={0.1}
                value={form.weightGoal.targetKg}
                onChange={(e) => handleWeightChange("targetKg", e.target.value)}
                className="tabular-metric w-full rounded border border-outline-variant bg-surface-lowest px-3 py-1.5 text-sm text-on-surface focus:border-primary focus:outline-none"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-on-surface-variant">
                {t("settings.weightTargetMonth")}
              </span>
              <select
                value={form.weightGoal.targetMonth}
                onChange={(e) =>
                  handleWeightChange("targetMonth", e.target.value)
                }
                className="tabular-metric w-full rounded border border-outline-variant bg-surface-lowest px-3 py-1.5 text-sm text-on-surface focus:border-primary focus:outline-none"
              >
                {Array.from({ length: 12 }, (_, idx) => {
                  const m = idx + 1;
                  return (
                    <option key={m} value={m}>
                      {formatMonthName(locale, m)}
                    </option>
                  );
                })}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-on-surface-variant">
                {t("settings.weightTargetYear")}
              </span>
              <input
                type="number"
                min={2020}
                max={2100}
                step={1}
                value={form.weightGoal.targetYear}
                onChange={(e) =>
                  handleWeightChange("targetYear", e.target.value)
                }
                className="tabular-metric w-full rounded border border-outline-variant bg-surface-lowest px-3 py-1.5 text-sm text-on-surface focus:border-primary focus:outline-none"
              />
            </label>
          </div>

          <div className="flex items-center justify-between rounded border border-outline-variant bg-surface-lowest px-3 py-2 text-xs text-on-surface-variant">
            <span>{t("settings.weightRoadmap")}</span>
            <span className="tabular-metric font-semibold text-on-surface">
              {form.weightGoal.startKg} → {form.weightGoal.targetKg} kg (
              {weightDelta > 0 ? `+${weightDelta}` : weightDelta} kg ·{" "}
              {formatMonthShort(locale, form.weightGoal.targetMonth)}/
              {form.weightGoal.targetYear})
            </span>
          </div>
        </section>

        {/* Study WIP Limit + Google Calendar */}
        <section className="flex flex-col justify-between gap-4 rounded-lg border border-outline-variant bg-surface-low p-6">
          <div className="flex flex-col gap-4">
            <div className="flex items-start gap-2.5 border-b border-outline-variant pb-3.5">
              <Layers
                className="mt-0.5 h-4 w-4 shrink-0 text-on-surface-variant"
                aria-hidden="true"
              />
              <div>
                <h2 className="font-editorial text-lg font-semibold text-on-surface">
                  {t("settings.wipTitle")}
                </h2>
                <p className="mt-0.5 text-xs text-on-surface-variant">
                  {t("settings.wipDesc")}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label={t("settings.wipDecAria")}
                onClick={() => handleWipChange(form.studyWipLimit - 1)}
                disabled={form.studyWipLimit <= 1}
                className="inline-flex h-9 w-9 items-center justify-center rounded border border-outline-variant bg-surface-lowest text-on-surface hover:bg-surface-container cursor-pointer disabled:opacity-40"
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>
              <input
                type="number"
                min={1}
                max={50}
                step={1}
                aria-label={t("settings.wipTitle")}
                value={form.studyWipLimit}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (Number.isFinite(val)) {
                    updateForm((prev) => ({
                      ...prev,
                      studyWipLimit: Math.round(val),
                    }));
                  }
                }}
                className="tabular-metric w-24 rounded border border-outline-variant bg-surface-lowest px-3 py-1.5 text-center text-lg font-semibold text-on-surface focus:border-primary focus:outline-none"
              />
              <button
                type="button"
                aria-label={t("settings.wipIncAria")}
                onClick={() => handleWipChange(form.studyWipLimit + 1)}
                disabled={form.studyWipLimit >= 50}
                className="inline-flex h-9 w-9 items-center justify-center rounded border border-outline-variant bg-surface-lowest text-on-surface hover:bg-surface-container cursor-pointer disabled:opacity-40"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="text-xs text-on-surface-variant">
                {t("settings.wipUnit")}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between rounded border border-outline-variant bg-surface-lowest px-3 py-2.5 text-xs">
            <span className="inline-flex items-center gap-1.5 text-on-surface-variant">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              Google Calendar
            </span>
            <span className="tabular-metric font-medium text-on-surface">
              {form.googleCalendar?.calendarName ?? "Yearly Study Plan"}
            </span>
          </div>
        </section>
      </div>

      {/* Section 7: Danger Zone */}
      <section
        aria-label={t("settings.dangerAria")}
        className="flex flex-col justify-between gap-4 rounded-lg border border-outline-variant bg-surface-low p-6 sm:flex-row sm:items-center"
      >
        <div className="flex flex-col gap-1">
          <h2 className="text-sm font-semibold text-error">
            {t("settings.dangerTitle")}
          </h2>
          <p className="text-xs text-on-surface-variant">
            {t("settings.dangerDesc")}
          </p>
        </div>

        <button
          type="button"
          onClick={signOut}
          disabled={!configured || !user}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded border border-error px-4 py-2 text-xs font-semibold text-error transition-colors hover:bg-error-container hover:text-on-error-container cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
        >
          {t("nav.signOut")}
        </button>
      </section>
    </div>
  );
}
