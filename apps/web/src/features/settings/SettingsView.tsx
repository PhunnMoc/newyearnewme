"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Calendar,
  Check,
  Layers,
  LogOut,
  Minus,
  Plus,
  RotateCcw,
  Save,
  Scale,
  Trash2,
  Trophy,
  User as UserIcon,
  Wallet,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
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

export function SettingsView() {
  const { user, configured, signOut } = useAuth();
  const { settings, loading, saving, error, isPreviewMode, saveSettings } =
    useUserSettings();

  const [draft, setDraft] = useState<UserSettings | null>(null);
  const [newExpenseName, setNewExpenseName] = useState("");
  const [newExpenseAmount, setNewExpenseAmount] = useState("");
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState(false);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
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
    setSavedToast(true);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setSavedToast(false);
    }, 3200);
  };

  const weightDelta = Number(
    (form.weightGoal.targetKg - form.weightGoal.startKg).toFixed(1)
  );
  const lastSyncedLabel = formatTimestampLabel(
    form.googleCalendar?.lastSyncedAt
  );

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-9 w-56 rounded bg-surface-container" />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="h-52 rounded-md border border-outline-variant bg-surface-container" />
          <div className="h-52 rounded-md border border-outline-variant bg-surface-container" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-outline-variant pb-5">
        <div>
          <h1 className="font-editorial text-3xl font-semibold tracking-tight text-on-surface">
            Cài đặt hệ thống
          </h1>
          <p className="mt-1 text-sm text-on-surface-variant">
            Quản lý khoản cố định mặc định, mốc Rank tiết kiệm, mục tiêu cân
            nặng, WIP Limit và kết nối Google Calendar.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {isDirty && (
            <button
              type="button"
              onClick={handleDiscard}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded border border-outline-variant bg-surface-container px-3 py-2 text-sm font-medium text-on-surface-variant transition-colors duration-150 hover:bg-surface-high hover:text-on-surface cursor-pointer disabled:opacity-50"
            >
              <RotateCcw className="h-4 w-4" />
              Hoàn tác
            </button>
          )}
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || Boolean(formError)}
            className="inline-flex items-center gap-2 rounded bg-primary px-4 py-2 text-sm font-semibold text-on-primary transition-opacity duration-150 hover:opacity-90 cursor-pointer disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Save className="h-4 w-4" />
            {saving ? "Đang lưu..." : "Lưu cài đặt"}
          </button>
        </div>
      </div>

      {/* Feedback Banners */}
      {savedToast && (
        <div
          role="status"
          className="flex items-center justify-between rounded-md border border-cat-health/50 bg-[var(--pastel-green-bg)] px-4 py-3 text-sm text-[var(--pastel-green-fg)]"
        >
          <span className="inline-flex items-center gap-2 font-medium">
            <Check className="h-4 w-4 shrink-0" />
            Đã lưu cài đặt thành công
            {isPreviewMode ? " (chế độ Preview cục bộ)." : " lên Firestore."}
          </span>
        </div>
      )}

      {(error || submitError) && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-md border border-error/40 bg-error-container px-4 py-3 text-sm text-on-error-container"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{submitError ?? error}</span>
        </div>
      )}

      {/* Section 1: Fixed Expenses */}
      <section className="rounded-md border border-outline-variant bg-surface-container p-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-outline-variant/70 pb-4">
          <div className="flex items-start gap-2.5">
            <Wallet className="mt-0.5 h-4 w-4 shrink-0 text-on-surface-variant" />
            <div>
              <h2 className="font-editorial text-xl font-semibold text-on-surface">
                Khoản cố định mặc định
              </h2>
              <p className="mt-0.5 text-xs text-on-surface-variant">
                Tự động nạp làm bản sao (snapshot) mỗi khi check-in tiết kiệm
                cuối tháng.
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-[11px] uppercase tracking-wider text-outline">
              Tổng cố định ({form.fixedExpenses.length}/100)
            </p>
            <p className="tabular-metric text-lg font-semibold text-on-surface">
              {formatVnd(fixedExpensesTotal)}
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-2.5">
          {form.fixedExpenses.length === 0 ? (
            <p className="rounded border border-dashed border-outline-variant bg-surface-low px-4 py-4 text-center text-xs text-outline">
              Chưa có khoản cố định nào. Thêm tiền nhà, điện nước, gửi gia
              đình... ở bên dưới.
            </p>
          ) : (
            form.fixedExpenses.map((item) => (
              <div
                key={item.id}
                className="grid grid-cols-1 gap-2 rounded border border-outline-variant bg-surface-low p-2.5 sm:grid-cols-[1fr_200px_auto] sm:items-center"
              >
                <input
                  type="text"
                  aria-label="Tên khoản cố định"
                  value={item.name}
                  onChange={(e) =>
                    handleUpdateExpense(item.id, { name: e.target.value })
                  }
                  placeholder="Tên khoản chi (VD: Tiền nhà)"
                  className="w-full rounded border border-outline-variant bg-surface-container px-3 py-1.5 text-sm text-on-surface placeholder:text-outline focus:border-outline focus:outline-none"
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
                    className="tabular-metric w-full rounded border border-outline-variant bg-surface-container py-1.5 pl-3 pr-8 text-right text-sm text-on-surface focus:border-outline focus:outline-none"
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
                    className="inline-flex h-8 w-8 items-center justify-center rounded border border-outline-variant bg-surface-container text-on-surface-variant transition-colors duration-150 hover:border-error/60 hover:text-error cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}

          {/* Add new fixed expense row */}
          <div className="mt-3 grid grid-cols-1 gap-2 rounded border border-outline-variant bg-surface-high/60 p-2.5 sm:grid-cols-[1fr_200px_auto] sm:items-center">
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
              className="w-full rounded border border-outline-variant bg-surface-container px-3 py-1.5 text-sm text-on-surface placeholder:text-outline focus:border-outline focus:outline-none"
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
                className="tabular-metric w-full rounded border border-outline-variant bg-surface-container py-1.5 pl-3 pr-8 text-right text-sm text-on-surface placeholder:text-outline focus:border-outline focus:outline-none"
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
              className="inline-flex items-center justify-center gap-1.5 rounded border border-outline-variant bg-surface-container px-3 py-1.5 text-sm font-medium text-on-surface transition-colors duration-150 hover:bg-surface-high cursor-pointer disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Plus className="h-4 w-4" />
              Thêm
            </button>
          </div>
        </div>
      </section>

      {/* Section 2: Saving Ranks */}
      <section className="rounded-md border border-outline-variant bg-surface-container p-5">
        <div className="flex items-start gap-2.5 border-b border-outline-variant/70 pb-4">
          <Trophy className="mt-0.5 h-4 w-4 shrink-0 text-on-surface-variant" />
          <div>
            <h2 className="font-editorial text-xl font-semibold text-on-surface">
              4 Mốc Rank Tiết kiệm
            </h2>
            <p className="mt-0.5 text-xs text-on-surface-variant">
              Hạng Đồng là mốc đạt chuẩn tháng. Thay đổi mốc mới không ảnh hưởng
              lịch sử các tháng đã check-in.
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {RANK_FIELDS.map(({ key, label, subtitle, dotClass }) => {
            const value = form.savingRanks[key];
            return (
              <div
                key={key}
                className="rounded border border-outline-variant bg-surface-low p-3.5"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-on-surface">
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
                    className={`tabular-metric w-full rounded border bg-surface-container py-1.5 pl-3 pr-8 text-right text-sm text-on-surface focus:outline-none ${
                      rankError
                        ? "border-error focus:border-error"
                        : "border-outline-variant focus:border-outline"
                    }`}
                  />
                  <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-outline">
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
            className="mt-3 flex items-center gap-2 rounded border border-error/40 bg-error-container px-3 py-2 text-xs text-on-error-container"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>{rankError}</span>
          </div>
        )}
      </section>

      {/* Section 3: Weight Goal & Study WIP Limit */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Weight Goal */}
        <section className="rounded-md border border-outline-variant bg-surface-container p-5">
          <div className="flex items-start gap-2.5 border-b border-outline-variant/70 pb-4">
            <Scale className="mt-0.5 h-4 w-4 shrink-0 text-on-surface-variant" />
            <div>
              <h2 className="font-editorial text-xl font-semibold text-on-surface">
                Mục tiêu Cân nặng
              </h2>
              <p className="mt-0.5 text-xs text-on-surface-variant">
                Hiển thị đường mục tiêu trên biểu đồ Sức khỏe và widget Android.
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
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
                className="tabular-metric w-full rounded border border-outline-variant bg-surface-low px-3 py-1.5 text-sm text-on-surface focus:border-outline focus:outline-none"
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
                className="tabular-metric w-full rounded border border-outline-variant bg-surface-low px-3 py-1.5 text-sm text-on-surface focus:border-outline focus:outline-none"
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
                className="tabular-metric w-full rounded border border-outline-variant bg-surface-low px-3 py-1.5 text-sm text-on-surface focus:border-outline focus:outline-none"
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
                className="tabular-metric w-full rounded border border-outline-variant bg-surface-low px-3 py-1.5 text-sm text-on-surface focus:border-outline focus:outline-none"
              />
            </label>
          </div>

          <div className="mt-4 flex items-center justify-between rounded border border-outline-variant bg-surface-low px-3 py-2 text-xs text-on-surface-variant">
            <span>Lộ trình dự kiến</span>
            <span className="tabular-metric font-semibold text-on-surface">
              {form.weightGoal.startKg} kg → {form.weightGoal.targetKg} kg (
              {weightDelta > 0 ? `+${weightDelta}` : weightDelta} kg · T
              {form.weightGoal.targetMonth}/{form.weightGoal.targetYear})
            </span>
          </div>
        </section>

        {/* Study WIP Limit */}
        <section className="flex flex-col justify-between rounded-md border border-outline-variant bg-surface-container p-5">
          <div>
            <div className="flex items-start gap-2.5 border-b border-outline-variant/70 pb-4">
              <Layers className="mt-0.5 h-4 w-4 shrink-0 text-on-surface-variant" />
              <div>
                <h2 className="font-editorial text-xl font-semibold text-on-surface">
                  WIP Limit Học tập
                </h2>
                <p className="mt-0.5 text-xs text-on-surface-variant">
                  Giới hạn số thẻ tối đa trong cột &ldquo;Đang học&rdquo; trên
                  Kanban Board (1–50).
                </p>
              </div>
            </div>

            <div className="mt-5 flex items-center gap-3">
              <button
                type="button"
                aria-label="Giảm WIP Limit"
                onClick={() => handleWipChange(form.studyWipLimit - 1)}
                disabled={form.studyWipLimit <= 1}
                className="inline-flex h-9 w-9 items-center justify-center rounded border border-outline-variant bg-surface-low text-on-surface hover:bg-surface-high cursor-pointer disabled:opacity-40"
              >
                <Minus className="h-4 w-4" />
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
                className="tabular-metric w-24 rounded border border-outline-variant bg-surface-low px-3 py-1.5 text-center text-lg font-semibold text-on-surface focus:border-outline focus:outline-none"
              />
              <button
                type="button"
                aria-label="Tăng WIP Limit"
                onClick={() => handleWipChange(form.studyWipLimit + 1)}
                disabled={form.studyWipLimit >= 50}
                className="inline-flex h-9 w-9 items-center justify-center rounded border border-outline-variant bg-surface-low text-on-surface hover:bg-surface-high cursor-pointer disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
              </button>
              <span className="text-xs text-on-surface-variant">
                thẻ cùng lúc
              </span>
            </div>
          </div>

          <p className="mt-5 rounded border border-outline-variant bg-surface-low px-3 py-2 text-xs text-on-surface-variant">
            Khuyến nghị giữ ở mức <span className="tabular-metric font-semibold text-on-surface">3–4</span> thẻ để tập trung hoàn thành sản phẩm đầu ra trước khi mở chủ đề mới.
          </p>
        </section>
      </div>

      {/* Section 4: Google Calendar & Account */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Google Calendar */}
        <section className="rounded-md border border-outline-variant bg-surface-container p-5">
          <div className="flex items-start justify-between gap-3 border-b border-outline-variant/70 pb-4">
            <div className="flex items-start gap-2.5">
              <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-on-surface-variant" />
              <div>
                <h2 className="font-editorial text-xl font-semibold text-on-surface">
                  Google Calendar
                </h2>
                <p className="mt-0.5 text-xs text-on-surface-variant">
                  Đồng bộ 1 chiều lịch Research tuần dạng All-day event.
                </p>
              </div>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                form.googleCalendar?.calendarName
                  ? "border-cat-health/40 bg-[var(--pastel-green-bg)] text-[var(--pastel-green-fg)]"
                  : "border-outline-variant bg-surface-low text-on-surface-variant"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  form.googleCalendar?.calendarName
                    ? "bg-cat-health"
                    : "bg-outline"
                }`}
              />
              {form.googleCalendar?.calendarName
                ? "Đã kết nối"
                : "Chưa kết nối"}
            </span>
          </div>

          <div className="mt-4 space-y-3 text-xs text-on-surface-variant">
            <div className="flex items-center justify-between rounded border border-outline-variant bg-surface-low px-3 py-2.5">
              <span>Sub-calendar đích</span>
              <span className="font-semibold text-on-surface">
                {form.googleCalendar?.calendarName ?? "Yearly Study Plan"}
              </span>
            </div>
            {lastSyncedLabel && (
              <div className="flex items-center justify-between rounded border border-outline-variant bg-surface-low px-3 py-2">
                <span>Đồng bộ gần nhất</span>
                <span className="tabular-metric text-on-surface">
                  {lastSyncedLabel}
                </span>
              </div>
            )}
            <p className="rounded border border-outline-variant bg-surface-low px-3 py-2.5 leading-relaxed">
              Đồng bộ OAuth Google Calendar sẽ kích hoạt tại tính năng{" "}
              <span className="font-semibold text-on-surface">F2.3</span> khi
              biến môi trường{" "}
              <code className="tabular-metric rounded bg-surface-high px-1 py-0.5 text-[11px] text-on-surface">
                NEXT_PUBLIC_GOOGLE_CLIENT_ID
              </code>{" "}
              được cấu hình.
            </p>
          </div>
        </section>

        {/* Account Info */}
        <section className="rounded-md border border-outline-variant bg-surface-container p-5">
          <div className="flex items-start gap-2.5 border-b border-outline-variant/70 pb-4">
            <UserIcon className="mt-0.5 h-4 w-4 shrink-0 text-on-surface-variant" />
            <div>
              <h2 className="font-editorial text-xl font-semibold text-on-surface">
                Tài khoản & Đồng bộ
              </h2>
              <p className="mt-0.5 text-xs text-on-surface-variant">
                Trạng thái phiên đăng nhập Firebase Auth và dữ liệu đám mây.
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-3 text-xs text-on-surface-variant">
            {configured && user ? (
              <>
                <div className="rounded border border-outline-variant bg-surface-low px-3 py-2.5">
                  <p className="text-sm font-semibold text-on-surface">
                    {user.displayName ?? "Người dùng Google"}
                  </p>
                  <p className="mt-0.5 text-xs text-on-surface-variant">
                    {user.email}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={signOut}
                  className="inline-flex items-center gap-1.5 rounded border border-outline-variant bg-surface-low px-3 py-2 text-xs font-medium text-on-surface-variant transition-colors duration-150 hover:bg-surface-high hover:text-on-surface cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Đăng xuất tài khoản
                </button>
              </>
            ) : (
              <div className="rounded border border-outline-variant bg-surface-low px-3 py-3 leading-relaxed">
                <p className="font-semibold text-on-surface">
                  Chế độ Preview cục bộ
                </p>
                <p className="mt-1">
                  Ứng dụng đang lưu thay đổi trên trình duyệt (localStorage). Khi
                  cấu hình biến môi trường Firebase, mọi cài đặt sẽ đồng bộ
                  realtime giữa Web và Android.
                </p>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
