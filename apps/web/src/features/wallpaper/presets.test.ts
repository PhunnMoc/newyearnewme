import { describe, expect, it } from "vitest";
import type { YearlyGoal } from "@/types/domain";
import {
  WALLPAPER_PRESETS,
  WALLPAPER_PRESET_LIST,
  computeCoverCropRect,
  computeSafeZoneLayout,
  getQuarterMonths,
  selectUpcomingGoals,
  truncateText,
  truncateTextWithMeasurer,
  wrapTextWithMeasurer,
} from "./presets";

describe("WALLPAPER_PRESETS", () => {
  it("defines all 7 device/resolution presets with exact dimensions", () => {
    expect(WALLPAPER_PRESET_LIST).toHaveLength(7);

    expect(WALLPAPER_PRESETS.desktop_fhd).toMatchObject({
      width: 1920,
      height: 1080,
      layoutKind: "desktop_4x3",
    });
    expect(WALLPAPER_PRESETS.desktop_qhd).toMatchObject({
      width: 2560,
      height: 1440,
      layoutKind: "desktop_4x3",
    });
    expect(WALLPAPER_PRESETS.desktop_4k).toMatchObject({
      width: 3840,
      height: 2160,
      layoutKind: "desktop_4x3",
    });
    expect(WALLPAPER_PRESETS.mobile_9_16).toMatchObject({
      width: 1080,
      height: 1920,
      layoutKind: "mobile_2x6",
    });
    expect(WALLPAPER_PRESETS.mobile_9_20).toMatchObject({
      width: 1080,
      height: 2400,
      layoutKind: "mobile_2x6",
    });
    expect(WALLPAPER_PRESETS.fold_cover_21_9).toMatchObject({
      width: 904,
      height: 2316,
      layoutKind: "fold_cover",
    });
    expect(WALLPAPER_PRESETS.fold_inner_6_5).toMatchObject({
      width: 1812,
      height: 2176,
      layoutKind: "fold_inner_split",
    });
  });
});

describe("computeSafeZoneLayout", () => {
  it("reserves 10% left icon margin and 8% bottom taskbar margin for Desktop 16:9", () => {
    const fhd = computeSafeZoneLayout(WALLPAPER_PRESETS.desktop_fhd);
    expect(fhd.contentRect.x).toBe(192);
    expect(fhd.guides.find((g) => g.id === "desktop_icons")?.rect.width).toBe(
      192
    );
    expect(fhd.guides.find((g) => g.id === "taskbar")?.rect).toEqual({
      x: 0,
      y: 1080 - Math.round(1080 * 0.08),
      width: 1920,
      height: Math.round(1080 * 0.08),
    });

    const uhd = computeSafeZoneLayout(WALLPAPER_PRESETS.desktop_4k);
    expect(uhd.contentRect.x).toBe(384);
    expect(uhd.guides.find((g) => g.id === "taskbar")?.rect.height).toBe(
      Math.round(2160 * 0.08)
    );
  });

  it("reserves 25% top clock zone for Mobile 9:16 and 28% for Mobile 9:20 plus 8% bottom dock", () => {
    const m16 = computeSafeZoneLayout(WALLPAPER_PRESETS.mobile_9_16);
    expect(m16.contentRect.y).toBe(480); // 25% of 1920
    expect(m16.guides.find((g) => g.id === "lockscreen_clock")?.rect.height).toBe(
      480
    );
    expect(m16.guides.find((g) => g.id === "mobile_dock")?.rect.height).toBe(
      Math.round(1920 * 0.08)
    );

    const m20 = computeSafeZoneLayout(WALLPAPER_PRESETS.mobile_9_20);
    expect(m20.contentRect.y).toBe(672); // 28% of 2400
    expect(m20.guides.find((g) => g.id === "lockscreen_clock")?.rect.height).toBe(
      672
    );
    expect(m20.guides.find((g) => g.id === "mobile_dock")?.rect.height).toBe(
      Math.round(2400 * 0.08)
    );
  });

  it("computes mandatory 5% vertical center hinge gutter for Fold Inner without overlapping halves", () => {
    const fold = computeSafeZoneLayout(WALLPAPER_PRESETS.fold_inner_6_5);
    const expectedGutterW = Math.round(1812 * 0.05); // 91px
    const expectedGutterX = Math.round((1812 - expectedGutterW) / 2);

    expect(fold.hingeGutterRect).toEqual({
      x: expectedGutterX,
      y: 0,
      width: expectedGutterW,
      height: 2176,
    });
    expect(fold.leftHalfRect).toBeDefined();
    expect(fold.rightHalfRect).toBeDefined();

    // Left half ends right at hinge left edge; right half starts at hinge right edge
    expect(fold.leftHalfRect!.x + fold.leftHalfRect!.width).toBe(
      fold.hingeGutterRect!.x
    );
    expect(fold.rightHalfRect!.x).toBe(
      fold.hingeGutterRect!.x + fold.hingeGutterRect!.width
    );
    // Symmetric usable widths on both sides of the hinge
    expect(
      Math.abs(fold.leftHalfRect!.width - fold.rightHalfRect!.width)
    ).toBeLessThanOrEqual(1);
    expect(fold.guides.some((g) => g.id === "fold_hinge")).toBe(true);
  });

  it("expands contentRect and removes guides when safe-zone reservations are disabled", () => {
    const desktopNoZones = computeSafeZoneLayout(WALLPAPER_PRESETS.desktop_fhd, {
      reserveDesktopIcons: false,
      reserveTopClock: true,
      reserveBottomBar: false,
      reserveFoldHinge: true,
    });
    expect(desktopNoZones.contentRect.x).toBe(Math.round(1920 * 0.04));
    expect(desktopNoZones.guides).toHaveLength(0);

    const mobileNoClock = computeSafeZoneLayout(WALLPAPER_PRESETS.mobile_9_20, {
      reserveDesktopIcons: true,
      reserveTopClock: false,
      reserveBottomBar: true,
      reserveFoldHinge: true,
    });
    expect(mobileNoClock.contentRect.y).toBe(Math.round(2400 * 0.05));
    expect(mobileNoClock.guides.map((g) => g.id)).toEqual(["mobile_dock"]);

    const foldNoHinge = computeSafeZoneLayout(WALLPAPER_PRESETS.fold_inner_6_5, {
      reserveDesktopIcons: true,
      reserveTopClock: true,
      reserveBottomBar: false,
      reserveFoldHinge: false,
    });
    expect(foldNoHinge.hingeGutterRect!.width).toBe(Math.round(1812 * 0.012));
    expect(foldNoHinge.guides).toHaveLength(0);
  });
});

describe("text truncation and wrapping helpers", () => {
  // Deterministic monospace width mock: 10px per character
  const monoMeasure = (s: string) => s.length * 10;

  it("keeps short text intact and ellipsizes long text cleanly within maxWidth", () => {
    expect(truncateTextWithMeasurer(monoMeasure, "IELTS 7.5", 120)).toBe(
      "IELTS 7.5"
    );

    const truncated = truncateTextWithMeasurer(
      monoMeasure,
      "Hoàn thành chứng chỉ Cloud Architect trong quý 2",
      150
    );
    expect(truncated.endsWith("…")).toBe(true);
    expect(monoMeasure(truncated)).toBeLessThanOrEqual(150);

    // Canvas-compatible wrapper delegates to measureText
    const fakeCtx = {
      measureText: (t: string) => ({ width: monoMeasure(t) }) as TextMetrics,
    };
    const viaCtx = truncateText(fakeCtx, "Mục tiêu rất dài cần cắt gọn", 100);
    expect(viaCtx.endsWith("…")).toBe(true);
    expect(monoMeasure(viaCtx)).toBeLessThanOrEqual(100);
  });

  it("handles zero or tiny maxWidth safely without throwing", () => {
    expect(truncateTextWithMeasurer(monoMeasure, "Hello", 0)).toBe("");
    expect(truncateTextWithMeasurer(monoMeasure, "Hello", 5)).toBe("");
    expect(truncateTextWithMeasurer(monoMeasure, "   ", 100)).toBe("");
  });

  it("wraps quote text into bounded lines and ellipsizes overflow on the last line", () => {
    const lines = wrapTextWithMeasurer(
      monoMeasure,
      "Từng bước nhỏ mỗi ngày tạo nên thay đổi lớn sau một năm.",
      200,
      2
    );
    expect(lines).toHaveLength(2);
    expect(lines[1].endsWith("…")).toBe(true);
    for (const line of lines) {
      expect(monoMeasure(line)).toBeLessThanOrEqual(200);
    }
  });
});

describe("layout data helpers", () => {
  it("computes cover crop rects preserving target aspect ratio without distortion", () => {
    // Wide landscape 4000x2000 -> portrait 1080x1920
    const cropPortrait = computeCoverCropRect(4000, 2000, 1080, 1920);
    expect(cropPortrait.height).toBe(2000);
    expect(cropPortrait.width / cropPortrait.height).toBeCloseTo(1080 / 1920, 4);
    expect(cropPortrait.x).toBeCloseTo((4000 - cropPortrait.width) / 2, 4);

    // Tall portrait 1000x2000 -> landscape 1920x1080
    const cropLandscape = computeCoverCropRect(1000, 2000, 1920, 1080);
    expect(cropLandscape.width).toBe(1000);
    expect(cropLandscape.width / cropLandscape.height).toBeCloseTo(
      1920 / 1080,
      4
    );
    expect(cropLandscape.y).toBeCloseTo((2000 - cropLandscape.height) / 2, 4);
  });

  it("maps months to their quarter for Mobile quarter-focus mode", () => {
    expect(getQuarterMonths(1)).toEqual({
      quarter: 1,
      months: [1, 2, 3],
      label: "Quý 1 (T1 – T3)",
    });
    expect(getQuarterMonths(5)).toEqual({
      quarter: 2,
      months: [4, 5, 6],
      label: "Quý 2 (T4 – T6)",
    });
    expect(getQuarterMonths(12)).toEqual({
      quarter: 4,
      months: [10, 11, 12],
      label: "Quý 4 (T10 – T12)",
    });
  });

  it("selects 3 nearest incomplete upcoming goals for Fold Cover layout", () => {
    const goals: YearlyGoal[] = [
      { id: "1", year: 2026, month: 1, title: "Done Jan", category: "study", status: "done", order: 0 },
      { id: "2", year: 2026, month: 2, title: "Past Todo Feb", category: "health", status: "todo", order: 0 },
      { id: "3", year: 2026, month: 4, title: "Done Apr", category: "saving", status: "done", order: 0 },
      { id: "4", year: 2026, month: 4, title: "Active Apr", category: "study", status: "in_progress", order: 1 },
      { id: "5", year: 2026, month: 5, title: "Upcoming May", category: "health", status: "todo", order: 0 },
      { id: "6", year: 2026, month: 7, title: "Upcoming Jul", category: "other", status: "todo", order: 0 },
      { id: "7", year: 2026, month: 9, title: "Upcoming Sep", category: "study", status: "todo", order: 0 },
    ];

    const picked = selectUpcomingGoals(goals, 4, 3);
    expect(picked.map((g) => g.id)).toEqual(["4", "5", "6"]);
  });
});
