import type { YearlyGoal } from "@/types/domain";

export type WallpaperPresetId =
  | "desktop_fhd"
  | "desktop_qhd"
  | "desktop_4k"
  | "mobile_9_16"
  | "mobile_9_20"
  | "fold_cover_21_9"
  | "fold_inner_6_5";

export type DeviceGroupId = "desktop" | "mobile" | "fold_cover" | "fold_inner";

export type WallpaperTheme = "dark_pastel" | "light_pastel" | "photo_overlay";

export type MobileLayoutMode = "grid_2x6" | "quarter_focus";

export type WallpaperLayoutKind =
  | "desktop_4x3"
  | "mobile_2x6"
  | "fold_cover"
  | "fold_inner_split";

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface WallpaperSafeZoneInsets {
  topPct: number;
  rightPct: number;
  bottomPct: number;
  leftPct: number;
  centerGutterPct?: number;
}

export interface WallpaperPreset {
  id: WallpaperPresetId;
  deviceGroup: DeviceGroupId;
  label: string;
  resolutionLabel: string;
  aspectLabel: string;
  width: number;
  height: number;
  layoutKind: WallpaperLayoutKind;
  safeZone: WallpaperSafeZoneInsets;
  safeZoneNote: string;
}

export interface SafeZoneGuide {
  id: string;
  label: string;
  rect: Rect;
  tone: "danger" | "warning";
}

export interface ComputedSafeZoneLayout {
  contentRect: Rect;
  hingeGutterRect?: Rect;
  leftHalfRect?: Rect;
  rightHalfRect?: Rect;
  guides: SafeZoneGuide[];
}

export interface SafeZoneReservationOptions {
  /** Desktop: chừa lề trái 10% cho icon desktop */
  reserveDesktopIcons: boolean;
  /** Mobile / Fold Cover: chừa vùng trên 24-28% cho đồng hồ Lockscreen */
  reserveTopClock: boolean;
  /** Desktop / Mobile / Fold: chừa cạnh dưới 7-8% cho Taskbar / Dock */
  reserveBottomBar: boolean;
  /** Fold Inner: chừa rãnh bản lề giữa 5% */
  reserveFoldHinge: boolean;
}

export const DEFAULT_SAFE_ZONE_RESERVATIONS: SafeZoneReservationOptions = {
  reserveDesktopIcons: true,
  reserveTopClock: true,
  reserveBottomBar: true,
  reserveFoldHinge: true,
};

export interface QuotePreset {
  id: string;
  label: string;
  text: string;
}

export const QUOTE_PRESETS: readonly QuotePreset[] = [
  {
    id: "small_steps",
    label: "Từng bước nhỏ",
    text: "Từng bước nhỏ mỗi ngày tạo nên thay đổi lớn sau một năm.",
  },
  {
    id: "discipline",
    label: "Kỷ luật",
    text: "Kỷ luật hôm nay là tự do của ngày mai.",
  },
  {
    id: "one_percent",
    label: "1% mỗi ngày",
    text: "Tốt hơn 1% mỗi ngày — bền bỉ quan trọng hơn hoàn hảo.",
  },
] as const;

export const DEFAULT_QUOTE = QUOTE_PRESETS[0].text;

export const WALLPAPER_PRESETS: Record<WallpaperPresetId, WallpaperPreset> = {
  desktop_fhd: {
    id: "desktop_fhd",
    deviceGroup: "desktop",
    label: "Desktop 16:9 · FHD",
    resolutionLabel: "1920 × 1080 (FHD)",
    aspectLabel: "16:9",
    width: 1920,
    height: 1080,
    layoutKind: "desktop_4x3",
    safeZone: {
      topPct: 0.045,
      rightPct: 0.04,
      bottomPct: 0.08,
      leftPct: 0.1,
    },
    safeZoneNote: "Lưới 4×3 · Chừa lề trái 10% (icon desktop) & đáy 8% (taskbar)",
  },
  desktop_qhd: {
    id: "desktop_qhd",
    deviceGroup: "desktop",
    label: "Desktop 16:9 · 2K QHD",
    resolutionLabel: "2560 × 1440 (2K)",
    aspectLabel: "16:9",
    width: 2560,
    height: 1440,
    layoutKind: "desktop_4x3",
    safeZone: {
      topPct: 0.045,
      rightPct: 0.04,
      bottomPct: 0.08,
      leftPct: 0.1,
    },
    safeZoneNote: "Lưới 4×3 · Chừa lề trái 10% (icon desktop) & đáy 8% (taskbar)",
  },
  desktop_4k: {
    id: "desktop_4k",
    deviceGroup: "desktop",
    label: "Desktop 16:9 · 4K UHD",
    resolutionLabel: "3840 × 2160 (4K)",
    aspectLabel: "16:9",
    width: 3840,
    height: 2160,
    layoutKind: "desktop_4x3",
    safeZone: {
      topPct: 0.045,
      rightPct: 0.04,
      bottomPct: 0.08,
      leftPct: 0.1,
    },
    safeZoneNote: "Lưới 4×3 · Chừa lề trái 10% (icon desktop) & đáy 8% (taskbar)",
  },
  mobile_9_16: {
    id: "mobile_9_16",
    deviceGroup: "mobile",
    label: "Mobile 9:16",
    resolutionLabel: "1080 × 1920 (9:16)",
    aspectLabel: "9:16",
    width: 1080,
    height: 1920,
    layoutKind: "mobile_2x6",
    safeZone: {
      topPct: 0.25,
      rightPct: 0.05,
      bottomPct: 0.08,
      leftPct: 0.05,
    },
    safeZoneNote: "Chừa 25% phía trên (đồng hồ Lockscreen) & 8% đáy (dock)",
  },
  mobile_9_20: {
    id: "mobile_9_20",
    deviceGroup: "mobile",
    label: "Mobile 9:20",
    resolutionLabel: "1080 × 2400 (9:20)",
    aspectLabel: "9:20",
    width: 1080,
    height: 2400,
    layoutKind: "mobile_2x6",
    safeZone: {
      topPct: 0.28,
      rightPct: 0.05,
      bottomPct: 0.08,
      leftPct: 0.05,
    },
    safeZoneNote: "Chừa 28% phía trên (đồng hồ Lockscreen) & 8% đáy (dock)",
  },
  fold_cover_21_9: {
    id: "fold_cover_21_9",
    deviceGroup: "fold_cover",
    label: "Fold Màn ngoài 21:9",
    resolutionLabel: "904 × 2316 (21:9)",
    aspectLabel: "21:9",
    width: 904,
    height: 2316,
    layoutKind: "fold_cover",
    safeZone: {
      topPct: 0.24,
      rightPct: 0.06,
      bottomPct: 0.08,
      leftPct: 0.06,
    },
    safeZoneNote: "Màn dọc hẹp · Tháng hiện tại + 3 mục tiêu gần nhất + tiến độ năm",
  },
  fold_inner_6_5: {
    id: "fold_inner_6_5",
    deviceGroup: "fold_inner",
    label: "Fold Màn trong ~6:5",
    resolutionLabel: "1812 × 2176 (~6:5)",
    aspectLabel: "~6:5",
    width: 1812,
    height: 2176,
    layoutKind: "fold_inner_split",
    safeZone: {
      topPct: 0.05,
      rightPct: 0.045,
      bottomPct: 0.07,
      leftPct: 0.045,
      centerGutterPct: 0.05,
    },
    safeZoneNote: "Lưới 4×3 tách đôi (2+2) · Chừa rãnh bản lề giữa 5%",
  },
};

export const WALLPAPER_PRESET_LIST: readonly WallpaperPreset[] =
  Object.values(WALLPAPER_PRESETS);

export interface DeviceGroupConfig {
  id: DeviceGroupId;
  label: string;
  defaultPresetId: WallpaperPresetId;
  presetIds: readonly WallpaperPresetId[];
}

export const DEVICE_GROUPS: readonly DeviceGroupConfig[] = [
  {
    id: "desktop",
    label: "Desktop 16:9",
    defaultPresetId: "desktop_fhd",
    presetIds: ["desktop_fhd", "desktop_qhd", "desktop_4k"],
  },
  {
    id: "mobile",
    label: "Mobile",
    defaultPresetId: "mobile_9_20",
    presetIds: ["mobile_9_16", "mobile_9_20"],
  },
  {
    id: "fold_cover",
    label: "Fold Màn ngoài",
    defaultPresetId: "fold_cover_21_9",
    presetIds: ["fold_cover_21_9"],
  },
  {
    id: "fold_inner",
    label: "Fold Màn trong",
    defaultPresetId: "fold_inner_6_5",
    presetIds: ["fold_inner_6_5"],
  },
] as const;

export function getPresetById(id: WallpaperPresetId): WallpaperPreset {
  return WALLPAPER_PRESETS[id];
}

export function getDeviceGroupById(id: DeviceGroupId): DeviceGroupConfig {
  return DEVICE_GROUPS.find((g) => g.id === id) ?? DEVICE_GROUPS[0];
}

/**
 * Computes exact safe-zone content bounding box, optional Fold center hinge gutter,
 * and preview-only safe zone guide rectangles.
 */
export function computeSafeZoneLayout(
  preset: WallpaperPreset,
  reservations: SafeZoneReservationOptions = DEFAULT_SAFE_ZONE_RESERVATIONS
): ComputedSafeZoneLayout {
  const { width: w, height: h, safeZone, layoutKind } = preset;

  const isDesktop = layoutKind === "desktop_4x3";
  const isMobileOrCover =
    layoutKind === "mobile_2x6" || layoutKind === "fold_cover";

  const effectiveTopPct =
    isMobileOrCover && !reservations.reserveTopClock ? 0.05 : safeZone.topPct;
  const effectiveLeftPct =
    isDesktop && !reservations.reserveDesktopIcons
      ? safeZone.rightPct
      : safeZone.leftPct;
  const effectiveBottomPct = !reservations.reserveBottomBar
    ? 0.04
    : safeZone.bottomPct;

  const top = Math.round(h * effectiveTopPct);
  const right = Math.round(w * safeZone.rightPct);
  const bottom = Math.round(h * effectiveBottomPct);
  const left = Math.round(w * effectiveLeftPct);

  const contentRect: Rect = {
    x: left,
    y: top,
    width: Math.max(0, w - left - right),
    height: Math.max(0, h - top - bottom),
  };

  const guides: SafeZoneGuide[] = [];

  if (isDesktop) {
    if (reservations.reserveDesktopIcons) {
      guides.push({
        id: "desktop_icons",
        label: `Vùng icon Desktop (${Math.round(safeZone.leftPct * 100)}%)`,
        rect: { x: 0, y: 0, width: left, height: h - bottom },
        tone: "warning",
      });
    }
    if (reservations.reserveBottomBar) {
      guides.push({
        id: "taskbar",
        label: `Thanh Taskbar (${Math.round(safeZone.bottomPct * 100)}%)`,
        rect: { x: 0, y: h - bottom, width: w, height: bottom },
        tone: "danger",
      });
    }
    return { contentRect, guides };
  }

  if (isMobileOrCover) {
    if (reservations.reserveTopClock) {
      guides.push({
        id: "lockscreen_clock",
        label: `Đồng hồ Lockscreen (${Math.round(safeZone.topPct * 100)}%)`,
        rect: { x: 0, y: 0, width: w, height: top },
        tone: "warning",
      });
    }
    if (reservations.reserveBottomBar) {
      guides.push({
        id: "mobile_dock",
        label: `Dock / Thanh điều hướng (${Math.round(safeZone.bottomPct * 100)}%)`,
        rect: { x: 0, y: h - bottom, width: w, height: bottom },
        tone: "danger",
      });
    }
    return { contentRect, guides };
  }

  // Fold inner (~6:5) with optional 5% vertical center hinge gutter
  const baseGutterPct = safeZone.centerGutterPct ?? 0.05;
  const gutterPct = reservations.reserveFoldHinge ? baseGutterPct : 0.012;
  const gutterWidth = Math.round(w * gutterPct);
  const gutterX = Math.round((w - gutterWidth) / 2);

  const hingeGutterRect: Rect = {
    x: gutterX,
    y: 0,
    width: gutterWidth,
    height: h,
  };

  const leftHalfRect: Rect = {
    x: contentRect.x,
    y: contentRect.y,
    width: Math.max(0, gutterX - contentRect.x),
    height: contentRect.height,
  };

  const rightStartX = gutterX + gutterWidth;
  const rightHalfRect: Rect = {
    x: rightStartX,
    y: contentRect.y,
    width: Math.max(0, contentRect.x + contentRect.width - rightStartX),
    height: contentRect.height,
  };

  if (reservations.reserveFoldHinge) {
    guides.push({
      id: "fold_hinge",
      label: `Bản lề gập Fold (${Math.round(baseGutterPct * 100)}%)`,
      rect: hingeGutterRect,
      tone: "danger",
    });
  }
  if (reservations.reserveBottomBar) {
    guides.push({
      id: "fold_dock",
      label: `Thanh tác vụ (${Math.round(safeZone.bottomPct * 100)}%)`,
      rect: { x: 0, y: h - bottom, width: w, height: bottom },
      tone: "warning",
    });
  }

  return {
    contentRect,
    hingeGutterRect,
    leftHalfRect,
    rightHalfRect,
    guides,
  };
}

/**
 * Pure text truncation helper using an injected width measurer so it is
 * deterministic and testable in Node without a real Canvas context.
 */
export function truncateTextWithMeasurer(
  measureWidth: (text: string) => number,
  text: string,
  maxWidth: number,
  ellipsis = "…"
): string {
  const normalized = text.trim();
  if (!normalized || maxWidth <= 0) return "";
  if (measureWidth(normalized) <= maxWidth) return normalized;

  if (measureWidth(ellipsis) > maxWidth) return "";

  let low = 0;
  let high = normalized.length;
  let best = "";

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const candidate = normalized.slice(0, mid).trimEnd() + ellipsis;
    if (measureWidth(candidate) <= maxWidth) {
      best = candidate;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }

  return best || ellipsis;
}

/**
 * Canvas 2D text truncation helper adding clean `…` so long goal titles
 * never overflow any month card or Fold cover layout.
 */
export function truncateText(
  ctx: Pick<CanvasRenderingContext2D, "measureText">,
  text: string,
  maxWidth: number
): string {
  return truncateTextWithMeasurer(
    (sample) => ctx.measureText(sample).width,
    text,
    maxWidth
  );
}

/**
 * Word-wraps text into at most `maxLines` lines, cleanly ellipsizing the final
 * line if remaining words exceed the available width.
 */
export function wrapTextWithMeasurer(
  measureWidth: (text: string) => number,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (!normalized || maxWidth <= 0 || maxLines <= 0) return [];

  const words = normalized.split(" ");
  const lines: string[] = [];
  let current = "";

  for (let i = 0; i < words.length; i += 1) {
    const word = words[i];
    const next = current ? `${current} ${word}` : word;

    if (measureWidth(next) <= maxWidth) {
      current = next;
      continue;
    }

    if (lines.length === maxLines - 1) {
      const remaining = current
        ? `${current} ${words.slice(i).join(" ")}`
        : words.slice(i).join(" ");
      lines.push(truncateTextWithMeasurer(measureWidth, remaining, maxWidth));
      return lines;
    }

    if (current) {
      lines.push(current);
      current =
        measureWidth(word) <= maxWidth
          ? word
          : truncateTextWithMeasurer(measureWidth, word, maxWidth);
    } else {
      lines.push(truncateTextWithMeasurer(measureWidth, word, maxWidth));
      current = "";
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current);
  }

  return lines;
}

/**
 * Computes source crop rectangle for `object-fit: cover` center-cropping
 * a user photo onto any target aspect ratio without distortion.
 */
export function computeCoverCropRect(
  sourceWidth: number,
  sourceHeight: number,
  targetWidth: number,
  targetHeight: number
): Rect {
  if (
    sourceWidth <= 0 ||
    sourceHeight <= 0 ||
    targetWidth <= 0 ||
    targetHeight <= 0
  ) {
    return { x: 0, y: 0, width: Math.max(0, sourceWidth), height: Math.max(0, sourceHeight) };
  }

  const sourceRatio = sourceWidth / sourceHeight;
  const targetRatio = targetWidth / targetHeight;

  if (sourceRatio > targetRatio) {
    // Source is wider than target -> crop left & right evenly
    const cropWidth = sourceHeight * targetRatio;
    const x = (sourceWidth - cropWidth) / 2;
    return { x, y: 0, width: cropWidth, height: sourceHeight };
  }

  // Source is taller than target -> crop top & bottom evenly
  const cropHeight = sourceWidth / targetRatio;
  const y = (sourceHeight - cropHeight) / 2;
  return { x: 0, y, width: sourceWidth, height: cropHeight };
}

/**
 * Returns the 3 months in the quarter containing `month` (1..12).
 */
export function getQuarterMonths(month: number): {
  quarter: 1 | 2 | 3 | 4;
  months: [number, number, number];
  label: string;
} {
  const clamped = Math.min(12, Math.max(1, Math.floor(month)));
  const quarter = (Math.floor((clamped - 1) / 3) + 1) as 1 | 2 | 3 | 4;
  const start = (quarter - 1) * 3 + 1;
  return {
    quarter,
    months: [start, start + 1, start + 2],
    label: `Quý ${quarter} (T${start} – T${start + 2})`,
  };
}

/**
 * Selects the nearest upcoming goals/deadlines for Fold Cover 21:9 narrow layout.
 * Prioritizes incomplete goals from `currentMonth` forward, then earlier incomplete goals,
 * then completed goals if fewer than `limit` exist.
 */
export function selectUpcomingGoals(
  goals: YearlyGoal[],
  currentMonth: number,
  limit = 3
): YearlyGoal[] {
  if (limit <= 0 || goals.length === 0) return [];

  const clampedMonth = Math.min(12, Math.max(1, Math.floor(currentMonth)));

  const sorted = [...goals].sort((a, b) => {
    const aDone = a.status === "done" ? 1 : 0;
    const bDone = b.status === "done" ? 1 : 0;
    if (aDone !== bDone) return aDone - bDone;

    const aUpcoming = a.month >= clampedMonth ? 0 : 1;
    const bUpcoming = b.month >= clampedMonth ? 0 : 1;
    if (aUpcoming !== bUpcoming) return aUpcoming - bUpcoming;

    if (a.month !== b.month) return a.month - b.month;
    return a.order - b.order;
  });

  return sorted.slice(0, limit);
}
