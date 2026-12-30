"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import {
  AlertCircle,
  Check,
  Scale,
  Settings2,
  Trash2,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useTheme } from "@/contexts/ThemeContext";
import type { WeightGoal, WeeklyHealthLog } from "@/types/domain";
import { formatWeekDateRange } from "./useHealthData";

interface WeightPoint {
  weekKey: string;
  label: string;
  dateRange: string;
  weightKg: number;
}

interface WeightTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: WeightPoint }>;
  targetKg: number;
}

function WeightTooltip({ active, payload, targetKg }: WeightTooltipProps) {
  const point = payload?.[0]?.payload;
  if (!active || !point) return null;

  const diffToTarget = point.weightKg - targetKg;
  const diffSign = diffToTarget > 0 ? "+" : "";

  return (
    <div className="rounded-md border border-outline-variant bg-surface-high px-3 py-2 text-xs">
      <p className="tabular-metric font-semibold text-on-surface">
        {point.label} · {point.dateRange}
      </p>
      <p className="tabular-metric mt-1 text-sm font-semibold text-on-surface">
        {point.weightKg.toFixed(1)} kg
      </p>
      <p className="tabular-metric mt-0.5 text-[11px] text-on-surface-variant">
        So với mục tiêu: {diffSign}
        {diffToTarget.toFixed(1)} kg
      </p>
    </div>
  );
}

interface WeightChartCardProps {
  year: number;
  logs: WeeklyHealthLog[];
  activeLog: WeeklyHealthLog;
  isCurrentWeek: boolean;
  isClientReady: boolean;
  weightGoal: WeightGoal;
  saving: boolean;
  onSaveWeight: (weightKg: number | undefined) => Promise<{
    ok: boolean;
    error?: string;
  }>;
}

export function WeightChartCard({
  year,
  logs,
  activeLog,
  isCurrentWeek,
  isClientReady,
  weightGoal,
  saving,
  onSaveWeight,
}: WeightChartCardProps) {
  const { theme } = useTheme();
  const [draft, setDraft] = useState<{ weekKey: string; value: string } | null>(
    null
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [savedWeekKey, setSavedWeekKey] = useState<string | null>(null);

  const inputValue =
    draft && draft.weekKey === activeLog.weekKey
      ? draft.value
      : activeLog.weightKg !== undefined
        ? String(activeLog.weightKg)
        : "";

  const latestLogged = useMemo(() => {
    const withWeight = logs.filter(
      (item): item is WeeklyHealthLog & { weightKg: number } =>
        typeof item.weightKg === "number" && item.weightKg > 0
    );
    if (withWeight.length === 0) return null;
    // logs are sorted ascending by weekKey; last item is latest logged weight
    return withWeight[withWeight.length - 1];
  }, [logs]);

  const yearWeightData = useMemo<WeightPoint[]>(() => {
    return logs
      .filter(
        (item): item is WeeklyHealthLog & { weightKg: number } =>
          item.year === year &&
          typeof item.weightKg === "number" &&
          item.weightKg > 0
      )
      .map((item) => ({
        weekKey: item.weekKey,
        label: `W${String(item.isoWeek).padStart(2, "0")}`,
        dateRange: formatWeekDateRange(item.weekKey),
        weightKg: item.weightKg,
      }));
  }, [logs, year]);

  const yDomain = useMemo<[number, number]>(() => {
    const values = yearWeightData.map((d) => d.weightKg);
    values.push(weightGoal.targetKg);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const pad = Math.max(0.8, (max - min) * 0.25);
    return [
      Math.max(0, Math.floor((min - pad) * 10) / 10),
      Math.ceil((max + pad) * 10) / 10,
    ];
  }, [yearWeightData, weightGoal.targetKg]);

  const deltaFromStart =
    latestLogged !== null ? latestLogged.weightKg - weightGoal.startKg : null;
  const remainingToTarget =
    latestLogged !== null ? latestLogged.weightKg - weightGoal.targetKg : null;

  const wantsLoss = weightGoal.targetKg < weightGoal.startKg;
  const wantsGain = weightGoal.targetKg > weightGoal.startKg;

  const isTargetReached =
    latestLogged !== null &&
    (wantsLoss
      ? latestLogged.weightKg <= weightGoal.targetKg
      : wantsGain
        ? latestLogged.weightKg >= weightGoal.targetKg
        : Math.abs(latestLogged.weightKg - weightGoal.targetKg) <= 0.2);

  const isDeltaFavorable =
    deltaFromStart !== null &&
    (isTargetReached ||
      (wantsLoss && deltaFromStart <= 0) ||
      (wantsGain && deltaFromStart >= 0) ||
      (!wantsLoss && !wantsGain && Math.abs(deltaFromStart) <= 0.5));

  const formatSignedKg = (val: number): string => {
    const rounded = Math.round(val * 10) / 10;
    if (Object.is(rounded, -0) || rounded === 0) return "0.0 kg";
    return `${rounded > 0 ? "+" : ""}${rounded.toFixed(1)} kg`;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSavedWeekKey(null);

    const normalized = inputValue.trim().replace(",", ".");
    if (!normalized) {
      setFormError("Vui lòng nhập cân nặng hợp lệ (VD: 66.4).");
      return;
    }
    const parsed = Number(normalized);
    if (!Number.isFinite(parsed) || parsed <= 0 || parsed > 500) {
      setFormError("Cân nặng phải lớn hơn 0 và tối đa 500 kg.");
      return;
    }

    const res = await onSaveWeight(parsed);
    if (!res.ok) {
      setFormError(res.error ?? "Không thể lưu cân nặng.");
      return;
    }
    setDraft(null);
    setSavedWeekKey(activeLog.weekKey);
  };

  const handleClearWeight = async () => {
    setFormError(null);
    setSavedWeekKey(null);
    const res = await onSaveWeight(undefined);
    if (!res.ok) {
      setFormError(res.error ?? "Không thể xóa cân nặng.");
      return;
    }
    setDraft(null);
  };

  const isDark = theme === "dark";
  const gridStroke = isDark ? "#2A2A2A" : "#E2E2E2";
  const axisStroke = isDark ? "#919191" : "#777777";
  const lineStroke = isDark ? "#86EFAC" : "#1B4D2E";
  const refStroke = isDark ? "#FDE68A" : "#6B440B";
  const dotFill = isDark ? "#1F1F1F" : "#FFFFFF";

  return (
    <section
      aria-label="Mục tiêu Cân nặng"
      className="rounded-md border border-outline-variant bg-surface-container p-5"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-outline-variant bg-surface-low text-on-surface">
            <Scale className="h-4 w-4" />
          </div>
          <div>
            <h2 className="font-editorial text-xl font-semibold text-on-surface">
              Mục tiêu Cân nặng
            </h2>
            <p className="text-xs text-on-surface-variant">
              Biến động cân nặng theo tuần trong năm {year} · Đích đến T
              {weightGoal.targetMonth}/{weightGoal.targetYear}
            </p>
          </div>
        </div>

        <Link
          href="/settings"
          className="inline-flex items-center gap-1.5 rounded border border-outline-variant bg-surface-low px-2.5 py-1.5 text-xs font-medium text-on-surface-variant transition-colors duration-150 hover:bg-surface-high hover:text-on-surface"
        >
          <Settings2 className="h-3.5 w-3.5" />
          Chỉnh mục tiêu
        </Link>
      </div>

      {/* Summary bar */}
      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-md border border-outline-variant bg-surface-low p-3.5">
          <p className="text-xs text-on-surface-variant">Bắt đầu</p>
          <p className="tabular-metric mt-1 text-xl font-semibold text-on-surface">
            {weightGoal.startKg.toFixed(1)}{" "}
            <span className="text-xs font-normal text-on-surface-variant">
              kg
            </span>
          </p>
          <p className="mt-0.5 text-[11px] text-on-surface-variant">
            Mốc xuất phát
          </p>
        </div>

        <div className="rounded-md border border-outline-variant bg-surface-low p-3.5">
          <p className="text-xs text-on-surface-variant">Hiện tại</p>
          <p className="tabular-metric mt-1 text-xl font-semibold text-on-surface">
            {latestLogged !== null ? (
              <>
                {latestLogged.weightKg.toFixed(1)}{" "}
                <span className="text-xs font-normal text-on-surface-variant">
                  kg
                </span>
              </>
            ) : (
              "—"
            )}
          </p>
          <p className="tabular-metric mt-0.5 text-[11px] text-on-surface-variant">
            {latestLogged !== null
              ? `Ghi nhận gần nhất: W${String(latestLogged.isoWeek).padStart(2, "0")}/${latestLogged.year}`
              : "Chưa có dữ liệu"}
          </p>
        </div>

        <div className="rounded-md border border-outline-variant bg-surface-low p-3.5">
          <p className="text-xs text-on-surface-variant">Mục tiêu</p>
          <p className="tabular-metric mt-1 text-xl font-semibold text-on-surface">
            {weightGoal.targetKg.toFixed(1)}{" "}
            <span className="text-xs font-normal text-on-surface-variant">
              kg
            </span>
          </p>
          <p className="tabular-metric mt-0.5 text-[11px] text-on-surface-variant">
            Tháng đích: T{weightGoal.targetMonth}/{weightGoal.targetYear}
          </p>
        </div>

        <div className="rounded-md border border-outline-variant bg-surface-low p-3.5">
          <p className="text-xs text-on-surface-variant">Tiến độ thay đổi</p>
          <div className="mt-1 flex items-center gap-2">
            {deltaFromStart !== null ? (
              <span
                className={`tabular-metric inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-sm font-semibold ${
                  isDeltaFavorable
                    ? "border-cat-health/40 bg-[var(--pastel-green-bg)] text-[var(--pastel-green-fg)]"
                    : "border-[var(--pastel-coral-fg)]/40 bg-[var(--pastel-coral-bg)] text-[var(--pastel-coral-fg)]"
                }`}
              >
                {deltaFromStart <= 0 ? (
                  <TrendingDown className="h-3.5 w-3.5" />
                ) : (
                  <TrendingUp className="h-3.5 w-3.5" />
                )}
                {formatSignedKg(deltaFromStart)}
              </span>
            ) : (
              <span className="tabular-metric text-xl font-semibold text-on-surface-variant">
                —
              </span>
            )}
          </div>
          <p className="tabular-metric mt-1 text-[11px] text-on-surface-variant">
            {remainingToTarget === null
              ? "Cập nhật cân nặng để xem tiến độ"
              : isTargetReached
                ? "Đã chạm mốc mục tiêu"
                : `Còn ${Math.abs(remainingToTarget).toFixed(1)} kg tới mục tiêu`}
          </p>
        </div>
      </div>

      {/* Quick inline weight update form */}
      <form
        onSubmit={handleSubmit}
        className="mt-4 flex flex-wrap items-end justify-between gap-3 rounded-md border border-outline-variant bg-surface-low p-3.5"
      >
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label
              htmlFor="weekly-weight-input"
              className="block text-xs font-semibold text-on-surface"
            >
              {isCurrentWeek
                ? "Cập nhật cân nặng tuần này"
                : `Cập nhật cân nặng Tuần ${activeLog.isoWeek}`}
            </label>
            <p className="tabular-metric mt-0.5 text-[11px] text-on-surface-variant">
              {activeLog.weekKey} ({formatWeekDateRange(activeLog.weekKey)})
            </p>
          </div>

          <div className="relative">
            <input
              id="weekly-weight-input"
              type="number"
              inputMode="decimal"
              step="0.1"
              min="0.1"
              max="500"
              placeholder="VD: 66.4"
              value={inputValue}
              onChange={(e) => {
                setFormError(null);
                setSavedWeekKey(null);
                setDraft({ weekKey: activeLog.weekKey, value: e.target.value });
              }}
              className="tabular-metric h-9 w-36 rounded border border-outline-variant bg-surface-container pl-3 pr-9 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:border-outline focus:outline-none"
            />
            <span className="tabular-metric pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-on-surface-variant">
              kg
            </span>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-9 items-center gap-1.5 rounded bg-primary px-3.5 text-xs font-semibold text-on-primary transition-opacity duration-150 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
          >
            <Check className="h-3.5 w-3.5" />
            Lưu cân nặng
          </button>

          {activeLog.weightKg !== undefined && (
            <button
              type="button"
              onClick={handleClearWeight}
              disabled={saving}
              title="Xóa cân nặng tuần này"
              className="inline-flex h-9 items-center gap-1 rounded border border-outline-variant bg-surface-container px-2.5 text-xs font-medium text-on-surface-variant transition-colors duration-150 hover:bg-surface-high hover:text-on-surface disabled:opacity-50 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Xóa
            </button>
          )}
        </div>

        <div className="min-h-[20px]">
          {formError && (
            <p className="inline-flex items-center gap-1 text-xs text-error">
              <AlertCircle className="h-3.5 w-3.5" />
              {formError}
            </p>
          )}
          {!formError && savedWeekKey === activeLog.weekKey && (
            <p className="inline-flex items-center gap-1 text-xs text-[var(--pastel-green-fg)]">
              <Check className="h-3.5 w-3.5" />
              Đã lưu cân nặng cho Tuần {activeLog.isoWeek}
            </p>
          )}
        </div>
      </form>

      {/* Recharts Line Chart */}
      <div className="mt-5">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-on-surface-variant">
          <span>Biểu đồ xu hướng cân nặng năm {year}</span>
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-cat-health" />
              Cân nặng tuần (kg)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 border-t border-dashed border-cat-saving" />
              Mục tiêu ({weightGoal.targetKg.toFixed(1)} kg)
            </span>
          </div>
        </div>

        {yearWeightData.length === 0 ? (
          <div className="flex h-60 flex-col items-center justify-center rounded-md border border-dashed border-outline-variant bg-surface-low px-4 text-center">
            <Scale className="h-6 w-6 text-on-surface-variant/70" />
            <p className="mt-2 text-sm font-medium text-on-surface">
              Chưa có dữ liệu cân nặng trong năm {year}
            </p>
            <p className="mt-1 max-w-md text-xs text-on-surface-variant">
              Nhập cân nặng ở ô phía trên để bắt đầu vẽ biểu đồ xu hướng so với
              mốc mục tiêu {weightGoal.targetKg.toFixed(1)} kg.
            </p>
          </div>
        ) : !isClientReady ? (
          <div className="h-64 rounded-md border border-outline-variant bg-surface-low" />
        ) : (
          <div className="h-64 w-full rounded-md border border-outline-variant bg-surface-low p-3">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <LineChart
                data={yearWeightData}
                margin={{ top: 14, right: 20, left: 0, bottom: 4 }}
              >
                <CartesianGrid
                  stroke={gridStroke}
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  stroke={axisStroke}
                  tick={{
                    fill: axisStroke,
                    fontSize: 11,
                    fontFamily: "var(--font-red-hat-mono), monospace",
                  }}
                  tickLine={false}
                  axisLine={{ stroke: gridStroke }}
                />
                <YAxis
                  domain={yDomain}
                  stroke={axisStroke}
                  width={46}
                  tick={{
                    fill: axisStroke,
                    fontSize: 11,
                    fontFamily: "var(--font-red-hat-mono), monospace",
                  }}
                  tickFormatter={(v: number) => `${v}`}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  content={<WeightTooltip targetKg={weightGoal.targetKg} />}
                  cursor={{ stroke: axisStroke, strokeDasharray: "3 3" }}
                />
                <ReferenceLine
                  y={weightGoal.targetKg}
                  stroke={refStroke}
                  strokeDasharray="5 5"
                  strokeWidth={1.5}
                  label={{
                    value: `Mục tiêu ${weightGoal.targetKg.toFixed(1)} kg`,
                    position: "insideTopRight",
                    fill: refStroke,
                    fontSize: 11,
                    fontFamily: "var(--font-red-hat-mono), monospace",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="weightKg"
                  stroke={lineStroke}
                  strokeWidth={2}
                  dot={{
                    r: 4,
                    fill: dotFill,
                    stroke: lineStroke,
                    strokeWidth: 2,
                  }}
                  activeDot={{
                    r: 6,
                    fill: lineStroke,
                    stroke: dotFill,
                    strokeWidth: 2,
                  }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </section>
  );
}
