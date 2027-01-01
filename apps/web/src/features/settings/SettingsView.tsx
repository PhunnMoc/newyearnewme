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
import { useTheme } from "@/contexts/ThemeContext";
import { useYear } from "@/contexts/YearContext";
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
  label: string;
  subtitle: string;
  dotClass: string;
}> = [
  {
    key: "bronze",
    label: "Hạng Đồng",
    subtitle: "Mốc đạt chuẩn",
    dotClass: "bg-rank-bronze",
  },
  {
    key: "silver",
    label: "Hạng Bạc",
    subtitle: "Vượt chuẩn",
    dotClass: "bg-rank-silver",
  },
  {
    key: "gold",
    label: "Hạng Vàng",
    subtitle: "Xuất sắc",
    dotClass: "bg-rank-gold",
  },
  {
    key: "diamond",
    label: "Kim Cương",
    subtitle: "Đột phá",
    dotClass: "bg-rank-diamond",
  },
];

function formatTimestampLabel(ts: TimestampLike | undefined): string | null {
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
  return new Intl.DateTimeFormat("vi-VN", {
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
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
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
  const rankError = validateSavingRanks(form.savingRanks);
  const formError = validateUserSettings(form);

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

  const handleDefaultYearChange = (raw: string) => {
    const parsed = Number(raw);
    if (Number.isInteger(parsed) && parsed >= 2000 && parsed <= 2100) {
      setYear(parsed);
      triggerSavedBadge();
    }
  };

  const handleSyncNow = () => {
    setSyncNotice("vừa xong");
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
    const err = validateUserSettings(form);
    if (err) {
      setSubmitError(err);
      return;
    }
    setSubmitError(null);
    const result = await saveSettings(form);
    if (!result.ok) {
      setSubmitError(result.error ?? "Không thể lưu cài đặt.");
      return;
    }
    setDraft(null);
    triggerSavedBadge();
  };

  const weightDelta = Number(
    (form.weightGoal.targetKg - form.weightGoal.startKg).toFixed(1)
  );
  const lastSyncedLabel =
    syncNotice ?? formatTimestampLabel(form.googleCalendar?.lastSyncedAt) ?? "vừa xong";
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
            Cài đặt &amp; Tài khoản
          </h1>
          <p className="text-pretty text-sm text-on-surface-variant">
            Quản lý tài khoản Google, đồng bộ thiết bị Android, giao diện, quy
            tắc nhắc nhở và các mốc mục tiêu Chronicle.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {savedToast && (
            <span
              role="status"
              className="tabular-metric inline-flex items-center gap-1.5 rounded-full bg-[var(--pastel-green-bg)] px-3 py-1 text-xs font-medium text-[var(--pastel-green-fg)]"
            >
              <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Đã lưu thay đổi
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
              Hoàn tác
            </button>
          )}
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || Boolean(formError)}
            className="inline-flex items-center gap-1.5 rounded bg-primary px-4 py-2 text-xs font-semibold text-on-primary transition-opacity hover:opacity-90 cursor-pointer disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            {saving ? "Đang lưu..." : "Lưu cài đặt"}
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

      {/* Section 1: Tài khoản Google & Đồng bộ */}
      <section
        aria-label="Tài khoản Google"
        className="flex flex-col gap-4 rounded-lg border border-outline-variant bg-surface-low p-6"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-editorial text-lg font-semibold text-on-surface">
            Tài khoản Google
          </h2>
          <span
            className={`tabular-metric inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-medium ${
              configured && user
                ? "bg-[var(--pastel-green-bg)] text-[var(--pastel-green-fg)]"
                : "bg-surface-high text-on-surface-variant"
            }`}
          >
            {configured && user ? "Đã liên kết" : "Preview cục bộ"}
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
                  ? (user.displayName ?? "Người dùng Google")
                  : "Chế độ Preview cục bộ"}
              </span>
              <span className="tabular-metric truncate text-xs text-on-surface-variant">
                {configured && user
                  ? (user.email ?? "Firebase Auth")
                  : "Dữ liệu lưu trên trình duyệt (localStorage)"}
              </span>
            </div>
          </div>

          {configured ? (
            <button
              type="button"
              onClick={user ? signInWithGoogle : signInWithGoogle}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded border border-outline-variant bg-surface-container px-4 py-2 text-xs font-semibold text-on-surface transition-colors hover:bg-surface-high cursor-pointer"
            >
              {user ? "Đổi tài khoản Google" : "Đăng nhập Google"}
            </button>
          ) : (
            <span className="tabular-metric shrink-0 rounded border border-outline-variant bg-surface-container px-3 py-1.5 text-xs text-on-surface-variant">
              Offline Mode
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
                ? `Thiết bị đang đồng bộ: Trình duyệt cục bộ · Lần cuối: ${lastSyncedLabel}`
                : `Thiết bị đang đồng bộ: Android newyearnewme · Lần cuối: ${lastSyncedLabel}`}
            </span>
          </div>
          <button
            type="button"
            onClick={handleSyncNow}
            className="inline-flex items-center gap-1.5 self-start rounded border border-outline-variant bg-surface-lowest px-3 py-1.5 text-xs font-semibold text-on-surface transition-colors hover:bg-surface-container cursor-pointer sm:self-auto"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Đồng bộ ngay
          </button>
        </div>
      </section>

      {/* Section 2: Giao diện & Năm mặc định */}
      <section
        aria-label="Giao diện và Năm mặc định"
        className="flex flex-col gap-4 rounded-lg border border-outline-variant bg-surface-low p-6"
      >
        <h2 className="font-editorial text-lg font-semibold text-on-surface">
          Giao diện &amp; Năm mặc định
        </h2>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-on-surface-variant">
              Chế độ hiển thị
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
                <span>Tối (Dark)</span>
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
                <span>Sáng (Light)</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="default-year-input"
              className="text-xs font-medium text-on-surface-variant"
            >
              Năm kế hoạch mặc định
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

      {/* Section 3: Nhắc nhở & Quy tắc */}
      <section
        aria-label="Nhắc nhở và Quy tắc"
        className="flex flex-col gap-4 rounded-lg border border-outline-variant bg-surface-low p-6"
      >
        <h2 className="font-editorial text-lg font-semibold text-on-surface">
          Nhắc nhở &amp; Quy tắc
        </h2>

        <div className="flex flex-col gap-2.5">
          <label className="flex cursor-pointer items-center justify-between gap-4 rounded border border-outline-variant bg-surface-lowest p-3.5 transition-colors hover:bg-surface-container/50">
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-semibold text-on-surface">
                Nhắc ôn tập nhẹ (30 / 60 ngày)
              </span>
              <span className="text-xs text-on-surface-variant">
                Tự động đưa Topic đã nắm vững vào hàng đợi ôn nhanh.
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
                Nhắc check-in cuối ngày trên Android
              </span>
              <span className="text-xs text-on-surface-variant">
                Gửi thông báo lúc 21:30 nếu chưa check-in thói quen hoặc biến
                động.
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
                Tự động tính Tích lũy ròng từ Biến động
              </span>
              <span className="text-xs text-on-surface-variant">
                Cập nhật Cấu trúc tháng trên Web mỗi khi nhập biến động ở
                Android.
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

      {/* Section 4: Khoản cố định mặc định (Firestore-backed) */}
      <section className="flex flex-col gap-4 rounded-lg border border-outline-variant bg-surface-low p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-outline-variant pb-4">
          <div className="flex items-start gap-2.5">
            <Wallet
              className="mt-0.5 h-4 w-4 shrink-0 text-on-surface-variant"
              aria-hidden="true"
            />
            <div>
              <h2 className="font-editorial text-lg font-semibold text-on-surface">
                Khoản cố định mặc định
              </h2>
              <p className="mt-0.5 text-xs text-on-surface-variant">
                Tự động nạp làm bản sao (snapshot) mỗi khi chốt sổ tiết kiệm
                cuối tháng.
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-[11px] uppercase tracking-wider text-outline">
              Tổng cố định ({form.fixedExpenses.length}/100)
            </p>
            <p className="tabular-metric text-base font-semibold text-on-surface">
              {formatVnd(fixedExpensesTotal)}
            </p>
          </div>
        </div>

        <div className="space-y-2.5">
          {form.fixedExpenses.length === 0 ? (
            <p className="rounded border border-dashed border-outline-variant bg-surface-lowest px-4 py-4 text-center text-xs text-outline">
              Chưa có khoản cố định nào. Thêm tiền nhà, điện nước, gửi gia
              đình... ở bên dưới.
            </p>
          ) : (
            form.fixedExpenses.map((item) => (
              <div
                key={item.id}
                className="grid grid-cols-1 gap-2 rounded border border-outline-variant bg-surface-lowest p-2.5 sm:grid-cols-[1fr_190px_auto] sm:items-center"
              >
                <input
                  type="text"
                  aria-label="Tên khoản cố định"
                  value={item.name}
                  onChange={(e) =>
                    handleUpdateExpense(item.id, { name: e.target.value })
                  }
                  placeholder="Tên khoản chi (VD: Tiền nhà)"
                  className="w-full rounded border border-outline-variant bg-surface-low px-3 py-1.5 text-sm text-on-surface placeholder:text-outline focus:border-primary focus:outline-none"
                />
                <div className="relative">
                  <input
                    type="number"
                    min={0}
                    step={100000}
                    aria-label={`Số tiền cho ${item.name}`}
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
                    aria-label={`Xóa ${item.name}`}
                    title="Xóa khoản cố định"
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
              placeholder="Thêm khoản mới (VD: Internet, Gym...)"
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
                placeholder="Số tiền (VND)"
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
              Thêm
            </button>
          </div>
        </div>
      </section>

      {/* Section 5: 4 Mốc Rank Tiết kiệm */}
      <section className="flex flex-col gap-4 rounded-lg border border-outline-variant bg-surface-low p-6">
        <div className="flex items-start gap-2.5 border-b border-outline-variant pb-4">
          <Trophy
            className="mt-0.5 h-4 w-4 shrink-0 text-on-surface-variant"
            aria-hidden="true"
          />
          <div>
            <h2 className="font-editorial text-lg font-semibold text-on-surface">
              4 Mốc Rank Tiết kiệm
            </h2>
            <p className="mt-0.5 text-xs text-on-surface-variant">
              Hạng Đồng là mốc đạt chuẩn tháng. Thay đổi mốc mới không ảnh hưởng
              lịch sử các tháng đã chốt sổ.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {RANK_FIELDS.map(({ key, label, subtitle, dotClass }) => {
            const value = form.savingRanks[key];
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
                  {subtitle}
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

      {/* Section 6: Mục tiêu Cân nặng & WIP Limit Học tập */}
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
                Mục tiêu Cân nặng
              </h2>
              <p className="mt-0.5 text-xs text-on-surface-variant">
                Hiển thị đường mục tiêu trên biểu đồ Sức khỏe và widget Android.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-on-surface-variant">
                Bắt đầu (kg)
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
                Mục tiêu (kg)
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
                Tháng đích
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
                      Tháng {m}
                    </option>
                  );
                })}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-on-surface-variant">
                Năm đích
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
            <span>Lộ trình dự kiến</span>
            <span className="tabular-metric font-semibold text-on-surface">
              {form.weightGoal.startKg} → {form.weightGoal.targetKg} kg (
              {weightDelta > 0 ? `+${weightDelta}` : weightDelta} kg · T
              {form.weightGoal.targetMonth}/{form.weightGoal.targetYear})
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
                  WIP Limit Học tập
                </h2>
                <p className="mt-0.5 text-xs text-on-surface-variant">
                  Giới hạn số thẻ tối đa trong cột &ldquo;Đang học&rdquo; trên
                  Kanban Board (1–50).
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Giảm WIP Limit"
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
                aria-label="WIP Limit Học tập"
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
                aria-label="Tăng WIP Limit"
                onClick={() => handleWipChange(form.studyWipLimit + 1)}
                disabled={form.studyWipLimit >= 50}
                className="inline-flex h-9 w-9 items-center justify-center rounded border border-outline-variant bg-surface-lowest text-on-surface hover:bg-surface-container cursor-pointer disabled:opacity-40"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="text-xs text-on-surface-variant">
                thẻ cùng lúc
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

      {/* Section 7: Vùng nguy hiểm (Isolated at bottom matching 14_web_settings_body.html) */}
      <section
        aria-label="Quản lý phiên đăng nhập"
        className="flex flex-col justify-between gap-4 rounded-lg border border-outline-variant bg-surface-low p-6 sm:flex-row sm:items-center"
      >
        <div className="flex flex-col gap-1">
          <h2 className="text-sm font-semibold text-error">
            Đăng xuất tài khoản
          </h2>
          <p className="text-xs text-on-surface-variant">
            Ngắt kết nối phiên đăng nhập Google trên trình duyệt này.
          </p>
        </div>

        <button
          type="button"
          onClick={signOut}
          disabled={!configured || !user}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded border border-error px-4 py-2 text-xs font-semibold text-error transition-colors hover:bg-error-container hover:text-on-error-container cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
        >
          Đăng xuất
        </button>
      </section>
    </div>
  );
}
