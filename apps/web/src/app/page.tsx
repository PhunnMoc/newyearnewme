"use client";

import Link from "next/link";
import { ArrowRight, CalendarRange, Image as ImageIcon } from "lucide-react";
import { useClientNow, useYear } from "@/contexts/YearContext";
import { calculateYearTimeProgress } from "@/lib/domain";

export default function HomePage() {
  const { year } = useYear();
  const clientNow = useClientNow();
  const timeProgress = clientNow
    ? calculateYearTimeProgress(year, clientNow)
    : { percent: 0, isoWeek: 0, totalWeeks: 52 };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-editorial text-3xl font-semibold tracking-tight text-on-surface">
            Kế hoạch Năm {year}
          </h1>
          <p className="mt-1 text-sm text-on-surface-variant">
            Toàn cảnh 12 tháng, tiến độ mục tiêu và xếp hạng tiết kiệm theo thời
            gian thực.
          </p>
        </div>
        <Link
          href="/wallpaper"
          className="inline-flex items-center gap-2 rounded bg-primary px-4 py-2 text-sm font-semibold text-on-primary transition-opacity duration-150 hover:opacity-90"
        >
          <ImageIcon className="h-4 w-4" />
          Xuất Wallpaper
        </Link>
      </div>

      {/* Progress Comparison Bar */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-md border border-outline-variant bg-surface-container p-4">
          <div className="flex items-center justify-between text-xs text-on-surface-variant">
            <span>Thời gian năm đã trôi qua</span>
            <span className="tabular-metric font-semibold text-on-surface">
              {timeProgress.percent}% · Tuần {timeProgress.isoWeek}/
              {timeProgress.totalWeeks}
            </span>
          </div>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-surface-highest">
            <div
              className="h-full rounded-full bg-primary transition-all duration-150"
              style={{ width: `${timeProgress.percent}%` }}
            />
          </div>
        </div>

        <div className="rounded-md border border-outline-variant bg-surface-container p-4">
          <div className="flex items-center justify-between text-xs text-on-surface-variant">
            <span>Mục tiêu đã hoàn thành</span>
            <span className="tabular-metric font-semibold text-on-surface">
              0% · 0/0 mục tiêu
            </span>
          </div>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-surface-highest">
            <div
              className="h-full rounded-full bg-cat-health transition-all duration-150"
              style={{ width: "0%" }}
            />
          </div>
        </div>
      </div>

      {/* 12-Month Grid Shell (to be connected to Firestore in F1.2) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 12 }, (_, idx) => {
          const month = idx + 1;
          return (
            <div
              key={month}
              className="flex min-h-[150px] flex-col justify-between rounded-md border border-outline-variant bg-surface-container p-4"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-on-surface">
                  Tháng {month}
                </span>
                <span className="tabular-metric rounded bg-surface-high px-1.5 py-0.5 text-[11px] text-on-surface-variant">
                  0/0
                </span>
              </div>
              <p className="text-xs text-outline">
                Chưa có mục tiêu — sẽ kết nối Firestore ở F1.2
              </p>
              <div className="flex items-center justify-between border-t border-outline-variant/60 pt-2 text-[11px] text-outline">
                <span className="inline-flex items-center gap-1">
                  <CalendarRange className="h-3 w-3" /> {String(month).padStart(2, "0")}/{year}
                </span>
                <ArrowRight className="h-3 w-3" />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
