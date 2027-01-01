import {
  formatMonthName,
  formatMonthShort,
  translate,
  type Locale,
} from "@/i18n";
import {
  calculateGoalCompletion,
  calculateYearTimeProgress,
} from "@/lib/domain";
import type {
  GoalCategory,
  MonthlySavingLog,
  SavingRank,
  YearlyGoal,
} from "@/types/domain";
import {
  computeCoverCropRect,
  computeSafeZoneLayout,
  getQuarterMonths,
  selectUpcomingGoals,
  truncateText,
  wrapTextWithMeasurer,
  type ComputedSafeZoneLayout,
  type MobileLayoutMode,
  type Rect,
  type SafeZoneReservationOptions,
  type WallpaperPreset,
  type WallpaperTheme,
} from "./presets";

export interface WallpaperRenderOptions {
  preset: WallpaperPreset;
  theme: WallpaperTheme;
  locale?: Locale;
  displayYear: number;
  currentMonth: number; // 1..12
  now: Date | null;
  goals: YearlyGoal[];
  savingsByMonth: Record<number, MonthlySavingLog>;
  showQuote: boolean;
  quote: string;
  showSafeZone: boolean;
  safeZoneReservations?: SafeZoneReservationOptions;
  showYearProgress: boolean;
  showRankBadges: boolean;
  mobileLayoutMode: MobileLayoutMode;
  photoImage: HTMLImageElement | null;
  photoBlurPx: number; // 0..16
  photoScrimPct: number; // 0..85
}

interface CanvasFontFamilies {
  serif: string;
  sans: string;
  mono: string;
}

interface RankBadgeStyle {
  bg: string;
  fg: string;
  label: string;
  short: string;
}

interface ThemePalette {
  canvasBg: string;
  cardBg: string;
  cardActiveBg: string;
  cardBorder: string;
  cardActiveBorder: string;
  frostedSheen?: string;
  textPrimary: string;
  textBody: string;
  textMuted: string;
  textDim: string;
  progressTrack: string;
  progressTimeFill: string;
  progressGoalFill: string;
  pillBg: string;
  pillText: string;
  divider: string;
  categories: Record<GoalCategory, string>;
  ranks: Record<Exclude<SavingRank, "none">, RankBadgeStyle>;
}

function getCategoryLegend(
  locale: Locale
): ReadonlyArray<{ key: GoalCategory; label: string }> {
  return [
    { key: "study", label: translate(locale, "category.study") },
    { key: "health", label: translate(locale, "category.health") },
    { key: "saving", label: translate(locale, "category.saving") },
    { key: "other", label: translate(locale, "category.other") },
  ];
}

function getThemePalette(theme: WallpaperTheme, locale: Locale): ThemePalette {
  const rankLabels = {
    bronze: {
      label: translate(locale, "saving.rank.bronze"),
      short: translate(locale, "saving.rank.bronzeShort"),
    },
    silver: {
      label: translate(locale, "saving.rank.silver"),
      short: translate(locale, "saving.rank.silverShort"),
    },
    gold: {
      label: translate(locale, "saving.rank.gold"),
      short: translate(locale, "saving.rank.goldShort"),
    },
    diamond: {
      label: translate(locale, "saving.rank.diamond"),
      short: translate(locale, "saving.rank.diamondShortCompact"),
    },
  };

  if (theme === "light_pastel") {
    return {
      canvasBg: "#F9F9F9",
      cardBg: "#FFFFFF",
      cardActiveBg: "#F3F3F3",
      cardBorder: "#C6C6C6",
      cardActiveBorder: "#474747",
      textPrimary: "#1B1B1B",
      textBody: "#272727",
      textMuted: "#5E5E5E",
      textDim: "#8C8C8C",
      progressTrack: "#E2E2E2",
      progressTimeFill: "#1B1B1B",
      progressGoalFill: "#1B4D2E",
      pillBg: "#EEEEEE",
      pillText: "#474747",
      divider: "#E5E5E5",
      categories: {
        study: "#3B82F6",
        health: "#16A34A",
        saving: "#D97706",
        other: "#9333EA",
      },
      ranks: {
        bronze: { bg: "#FFEDD5", fg: "#9A3412", ...rankLabels.bronze },
        silver: { bg: "#E2E8F0", fg: "#334155", ...rankLabels.silver },
        gold: { bg: "#FDECC8", fg: "#6B440B", ...rankLabels.gold },
        diamond: { bg: "#D3E5EF", fg: "#183B56", ...rankLabels.diamond },
      },
    };
  }

  if (theme === "photo_overlay") {
    return {
      canvasBg: "#111317",
      cardBg: "rgba(18, 19, 23, 0.56)",
      cardActiveBg: "rgba(30, 32, 38, 0.68)",
      cardBorder: "rgba(255, 255, 255, 0.2)",
      cardActiveBorder: "rgba(255, 255, 255, 0.48)",
      frostedSheen: "rgba(255, 255, 255, 0.14)",
      textPrimary: "#FFFFFF",
      textBody: "rgba(255, 255, 255, 0.92)",
      textMuted: "rgba(255, 255, 255, 0.72)",
      textDim: "rgba(255, 255, 255, 0.48)",
      progressTrack: "rgba(255, 255, 255, 0.18)",
      progressTimeFill: "#FFFFFF",
      progressGoalFill: "#86EFAC",
      pillBg: "rgba(255, 255, 255, 0.13)",
      pillText: "rgba(255, 255, 255, 0.9)",
      divider: "rgba(255, 255, 255, 0.14)",
      categories: {
        study: "#93C5FD",
        health: "#86EFAC",
        saving: "#FDE68A",
        other: "#D8B4FE",
      },
      ranks: {
        bronze: { bg: "rgba(58, 40, 24, 0.85)", fg: "#FDBA74", ...rankLabels.bronze },
        silver: { bg: "rgba(38, 46, 56, 0.85)", fg: "#CBD5E1", ...rankLabels.silver },
        gold: { bg: "rgba(58, 46, 26, 0.85)", fg: "#FDE68A", ...rankLabels.gold },
        diamond: { bg: "rgba(30, 50, 66, 0.88)", fg: "#93C5FD", ...rankLabels.diamond },
      },
    };
  }

  // dark_pastel (Chronicle Slate default)
  return {
    canvasBg: "#131313",
    cardBg: "#1F1F1F",
    cardActiveBg: "#252525",
    cardBorder: "#474747",
    cardActiveBorder: "#8A8A8A",
    textPrimary: "#FFFFFF",
    textBody: "#E2E2E2",
    textMuted: "#A8A8A8",
    textDim: "#737373",
    progressTrack: "#2E2E2E",
    progressTimeFill: "#FFFFFF",
    progressGoalFill: "#86EFAC",
    pillBg: "#2A2A2A",
    pillText: "#C6C6C6",
    divider: "#303030",
    categories: {
      study: "#93C5FD",
      health: "#86EFAC",
      saving: "#FDE68A",
      other: "#D8B4FE",
    },
    ranks: {
      bronze: { bg: "#3A2818", fg: "#FDBA74", ...rankLabels.bronze },
      silver: { bg: "#262E36", fg: "#CBD5E1", ...rankLabels.silver },
      gold: { bg: "#3A2E1A", fg: "#FDE68A", ...rankLabels.gold },
      diamond: { bg: "#1E3242", fg: "#93C5FD", ...rankLabels.diamond },
    },
  };
}

function resolveCanvasFonts(): CanvasFontFamilies {
  const fallback: CanvasFontFamilies = {
    serif: '"Playfair Display", Georgia, serif',
    sans: '"Raleway", system-ui, -apple-system, sans-serif',
    mono: '"Red Hat Mono", ui-monospace, SFMono-Regular, monospace',
  };

  if (typeof window === "undefined" || typeof document === "undefined") {
    return fallback;
  }

  const rootStyle = window.getComputedStyle(document.documentElement);
  const playfair = rootStyle.getPropertyValue("--font-playfair").trim();
  const raleway = rootStyle.getPropertyValue("--font-raleway").trim();
  const mono = rootStyle.getPropertyValue("--font-red-hat-mono").trim();

  return {
    serif: playfair ? `${playfair}, ${fallback.serif}` : fallback.serif,
    sans: raleway ? `${raleway}, ${fallback.sans}` : fallback.sans,
    mono: mono ? `${mono}, ${fallback.mono}` : fallback.mono,
  };
}

function makeFont(
  family: string,
  sizePx: number,
  weight: 400 | 500 | 600 | 700 = 400,
  italic = false
): string {
  const style = italic ? "italic " : "";
  return `${style}${weight} ${Math.max(8, Math.round(sizePx))}px ${family}`;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number
): void {
  const r = Math.min(radius, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawCardFrame(
  ctx: CanvasRenderingContext2D,
  rect: Rect,
  radius: number,
  palette: ThemePalette,
  borderWidth: number,
  isActive = false
): void {
  ctx.save();
  drawRoundedRectPath(ctx, rect.x, rect.y, rect.width, rect.height, radius);
  ctx.fillStyle = isActive ? palette.cardActiveBg : palette.cardBg;
  ctx.fill();

  if (palette.frostedSheen) {
    const sheenGrad = ctx.createLinearGradient(
      rect.x,
      rect.y,
      rect.x,
      rect.y + Math.min(rect.height * 0.45, 90)
    );
    sheenGrad.addColorStop(0, palette.frostedSheen);
    sheenGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = sheenGrad;
    ctx.fill();
  }

  ctx.lineWidth = borderWidth;
  ctx.strokeStyle = isActive ? palette.cardActiveBorder : palette.cardBorder;
  ctx.stroke();
  ctx.restore();
}

function drawBackground(
  ctx: CanvasRenderingContext2D,
  options: WallpaperRenderOptions,
  palette: ThemePalette
): void {
  const { width, height } = options.preset;

  ctx.save();
  ctx.fillStyle = palette.canvasBg;
  ctx.fillRect(0, 0, width, height);

  if (options.theme === "photo_overlay") {
    const scale = Math.min(width, height) / 1080;
    const blurPx = Math.max(0, Math.min(16, options.photoBlurPx)) * scale;

    if (
      options.photoImage &&
      options.photoImage.naturalWidth > 0 &&
      options.photoImage.naturalHeight > 0
    ) {
      const crop = computeCoverCropRect(
        options.photoImage.naturalWidth,
        options.photoImage.naturalHeight,
        width,
        height
      );
      const bleed = Math.ceil(blurPx * 2.2);

      ctx.save();
      if (blurPx > 0.25) {
        ctx.filter = `blur(${blurPx.toFixed(1)}px)`;
      }
      ctx.drawImage(
        options.photoImage,
        crop.x,
        crop.y,
        crop.width,
        crop.height,
        -bleed,
        -bleed,
        width + bleed * 2,
        height + bleed * 2
      );
      ctx.restore();
    } else {
      // Elegant moody editorial slate gradient placeholder when no photo is selected yet
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, "#1E293B");
      grad.addColorStop(0.45, "#15171C");
      grad.addColorStop(1, "#2A1F33");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      const radial = ctx.createRadialGradient(
        width * 0.72,
        height * 0.22,
        0,
        width * 0.72,
        height * 0.22,
        Math.max(width, height) * 0.55
      );
      radial.addColorStop(0, "rgba(147, 197, 253, 0.16)");
      radial.addColorStop(0.55, "rgba(216, 180, 254, 0.08)");
      radial.addColorStop(1, "rgba(19, 19, 19, 0)");
      ctx.fillStyle = radial;
      ctx.fillRect(0, 0, width, height);
    }

    const scrimAlpha = Math.max(0, Math.min(85, options.photoScrimPct)) / 100;
    ctx.fillStyle = `rgba(10, 10, 14, ${scrimAlpha.toFixed(3)})`;
    ctx.fillRect(0, 0, width, height);
  }

  ctx.restore();
}

function drawProgressSection(
  ctx: CanvasRenderingContext2D,
  rect: Rect,
  timePercent: number,
  isoWeek: number,
  totalWeeks: number,
  goalPercent: number,
  completedGoals: number,
  totalGoals: number,
  palette: ThemePalette,
  fonts: CanvasFontFamilies,
  scale: number,
  locale: Locale,
  compact = false
): void {
  const padX = Math.round((compact ? 14 : 18) * scale);
  const padY = Math.round((compact ? 12 : 14) * scale);
  const radius = Math.round(8 * scale);

  drawCardFrame(ctx, rect, radius, palette, Math.max(1, scale), false);

  const innerX = rect.x + padX;
  const innerW = rect.width - padX * 2;
  const barH = Math.max(4, Math.round((compact ? 6 : 7) * scale));
  const labelSize = Math.round((compact ? 12 : 13) * scale);
  const valueSize = Math.round((compact ? 12 : 13) * scale);

  const rowGap = Math.round((compact ? 12 : 14) * scale);
  const rowHeight = labelSize + barH + Math.round(8 * scale);
  const totalContentH = rowHeight * 2 + rowGap;
  const startY = rect.y + Math.max(padY, (rect.height - totalContentH) / 2);

  // Row 1: Year Time Elapsed
  const y1 = startY;
  ctx.textBaseline = "top";
  ctx.font = makeFont(fonts.sans, labelSize, 600);
  ctx.fillStyle = palette.textMuted;
  ctx.textAlign = "left";
  ctx.fillText(translate(locale, "wallpaper.canvas.timeElapsed"), innerX, y1);

  ctx.font = makeFont(fonts.mono, valueSize, 600);
  ctx.fillStyle = palette.textPrimary;
  ctx.textAlign = "right";
  const timeText = compact
    ? `${timePercent}%`
    : translate(locale, "wallpaper.canvas.weekShort", {
        percent: timePercent,
        isoWeek,
        totalWeeks,
      });
  ctx.fillText(timeText, innerX + innerW, y1);

  const bar1Y = y1 + labelSize + Math.round(7 * scale);
  drawRoundedRectPath(ctx, innerX, bar1Y, innerW, barH, barH / 2);
  ctx.fillStyle = palette.progressTrack;
  ctx.fill();

  const fill1W = Math.round((innerW * Math.max(0, Math.min(100, timePercent))) / 100);
  if (fill1W > 0) {
    drawRoundedRectPath(ctx, innerX, bar1Y, Math.max(barH, fill1W), barH, barH / 2);
    ctx.fillStyle = palette.progressTimeFill;
    ctx.fill();
  }

  // Row 2: Goal Completion
  const y2 = y1 + rowHeight + rowGap;
  ctx.font = makeFont(fonts.sans, labelSize, 600);
  ctx.fillStyle = palette.textMuted;
  ctx.textAlign = "left";
  ctx.fillText(translate(locale, "wallpaper.canvas.goalsCompleted"), innerX, y2);

  ctx.font = makeFont(fonts.mono, valueSize, 600);
  ctx.fillStyle = palette.textPrimary;
  ctx.textAlign = "right";
  ctx.fillText(
    `${goalPercent}% · ${completedGoals}/${totalGoals}`,
    innerX + innerW,
    y2
  );

  const bar2Y = y2 + labelSize + Math.round(7 * scale);
  drawRoundedRectPath(ctx, innerX, bar2Y, innerW, barH, barH / 2);
  ctx.fillStyle = palette.progressTrack;
  ctx.fill();

  const fill2W = Math.round((innerW * Math.max(0, Math.min(100, goalPercent))) / 100);
  if (fill2W > 0) {
    drawRoundedRectPath(ctx, innerX, bar2Y, Math.max(barH, fill2W), barH, barH / 2);
    ctx.fillStyle = palette.progressGoalFill;
    ctx.fill();
  }
}

interface MonthCardRenderParams {
  rect: Rect;
  month: number;
  isCurrentMonth: boolean;
  goals: YearlyGoal[];
  savingLog?: MonthlySavingLog;
  showRankBadges: boolean;
  palette: ThemePalette;
  fonts: CanvasFontFamilies;
  scale: number;
  locale: Locale;
  compact?: boolean;
  spacious?: boolean;
}

function drawMonthCard(
  ctx: CanvasRenderingContext2D,
  params: MonthCardRenderParams
): void {
  const {
    rect,
    month,
    isCurrentMonth,
    goals,
    savingLog,
    showRankBadges,
    palette,
    fonts,
    scale,
    locale,
    compact = false,
    spacious = false,
  } = params;

  const radius = Math.round((spacious ? 12 : compact ? 8 : 9) * scale);
  const padX = Math.round((spacious ? 24 : compact ? 13 : 16) * scale);
  const padY = Math.round((spacious ? 20 : compact ? 11 : 13) * scale);

  drawCardFrame(
    ctx,
    rect,
    radius,
    palette,
    Math.max(1, (isCurrentMonth ? 1.5 : 1) * scale),
    isCurrentMonth
  );

  const headerSize = Math.round((spacious ? 24 : compact ? 15 : 16) * scale);
  const badgeSize = Math.round((spacious ? 15 : compact ? 11 : 12) * scale);
  const headerY = rect.y + padY;

  // Month title
  ctx.textBaseline = "middle";
  const headerCenterY = headerY + headerSize * 0.55;
  let titleX = rect.x + padX;

  if (isCurrentMonth) {
    const activeDotR = Math.max(2.5, Math.round(3.5 * scale));
    ctx.beginPath();
    ctx.arc(titleX + activeDotR, headerCenterY, activeDotR, 0, Math.PI * 2);
    ctx.fillStyle = palette.categories.health;
    ctx.fill();
    titleX += activeDotR * 2 + Math.round(6 * scale);
  }

  ctx.font = makeFont(fonts.sans, headerSize, 700);
  ctx.fillStyle = palette.textPrimary;
  ctx.textAlign = "left";
  ctx.fillText(formatMonthName(locale, month), titleX, headerCenterY);

  // Right cluster: Completion ratio + optional Saving Rank badge
  let rightCursor = rect.x + rect.width - padX;
  const doneCount = goals.filter((g) => g.status === "done").length;
  const ratioText = `${doneCount}/${goals.length}`;

  ctx.font = makeFont(fonts.mono, badgeSize, 600);
  const ratioTextW = ctx.measureText(ratioText).width;
  const pillPadX = Math.round((compact ? 6 : 8) * scale);
  const pillH = Math.round(badgeSize + (compact ? 7 : 9) * scale);
  const ratioPillW = ratioTextW + pillPadX * 2;
  const ratioPillX = rightCursor - ratioPillW;
  const pillY = headerCenterY - pillH / 2;

  drawRoundedRectPath(ctx, ratioPillX, pillY, ratioPillW, pillH, Math.round(4 * scale));
  ctx.fillStyle = palette.pillBg;
  ctx.fill();
  ctx.fillStyle = palette.pillText;
  ctx.textAlign = "center";
  ctx.fillText(ratioText, ratioPillX + ratioPillW / 2, headerCenterY + 0.5);

  rightCursor = ratioPillX - Math.round(6 * scale);

  const rank = savingLog?.rankSnapshot;
  if (showRankBadges && rank && rank !== "none") {
    const rankStyle = palette.ranks[rank];
    const rankLabel = compact ? rankStyle.short : rankStyle.label;
    ctx.font = makeFont(fonts.sans, Math.round(badgeSize * 0.92), 600);
    const rankW = ctx.measureText(rankLabel).width + pillPadX * 1.8;
    const rankX = rightCursor - rankW;

    // Only draw if it won't collide with the month title
    const minSafeX = titleX + Math.round((compact ? 78 : 92) * scale);
    if (rankX > minSafeX) {
      drawRoundedRectPath(ctx, rankX, pillY, rankW, pillH, Math.round(4 * scale));
      ctx.fillStyle = rankStyle.bg;
      ctx.fill();
      ctx.fillStyle = rankStyle.fg;
      ctx.textAlign = "center";
      ctx.fillText(rankLabel, rankX + rankW / 2, headerCenterY + 0.5);
    }
  }

  // Divider line
  const dividerY = headerY + headerSize + Math.round((spacious ? 14 : compact ? 8 : 10) * scale);
  ctx.beginPath();
  ctx.moveTo(rect.x + padX, dividerY);
  ctx.lineTo(rect.x + rect.width - padX, dividerY);
  ctx.lineWidth = Math.max(1, scale * 0.85);
  ctx.strokeStyle = palette.divider;
  ctx.stroke();

  // Goals list
  const listTop = dividerY + Math.round((spacious ? 16 : compact ? 9 : 11) * scale);
  const listBottom = rect.y + rect.height - padY;
  const availableH = Math.max(0, listBottom - listTop);

  const itemFontSize = Math.round((spacious ? 20 : compact ? 13 : 14) * scale);
  const rowStep = Math.round((spacious ? 36 : compact ? 22 : 25) * scale);
  const dotR = Math.max(3, Math.round((spacious ? 5 : compact ? 3.5 : 4) * scale));
  const textStartX = rect.x + padX + dotR * 2 + Math.round((spacious ? 12 : 8) * scale);
  const maxTextW = rect.x + rect.width - padX - textStartX;

  if (goals.length === 0) {
    ctx.font = makeFont(fonts.sans, Math.round(itemFontSize * 0.92), 400);
    ctx.fillStyle = palette.textDim;
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(
      compact ? "—" : translate(locale, "wallpaper.canvas.noGoals"),
      rect.x + padX,
      listTop
    );
    return;
  }

  const maxSlots = Math.max(1, Math.floor((availableH + 4 * scale) / rowStep));
  const needsOverflowLine = goals.length > maxSlots;
  const visibleCount = needsOverflowLine ? Math.max(1, maxSlots - 1) : goals.length;
  const visibleGoals = goals.slice(0, visibleCount);

  ctx.textBaseline = "middle";
  ctx.textAlign = "left";

  visibleGoals.forEach((goal, idx) => {
    const cy = listTop + idx * rowStep + itemFontSize * 0.55;
    const dotColor = palette.categories[goal.category] ?? palette.categories.other;
    const isDone = goal.status === "done";

    // Category dot
    ctx.save();
    ctx.globalAlpha = isDone ? 0.45 : 1;
    ctx.beginPath();
    ctx.arc(rect.x + padX + dotR, cy, dotR, 0, Math.PI * 2);
    ctx.fillStyle = dotColor;
    ctx.fill();
    ctx.restore();

    // Title with clean truncation
    ctx.font = makeFont(fonts.sans, itemFontSize, isDone ? 400 : 500);
    const label = truncateText(ctx, goal.title, maxTextW);
    ctx.fillStyle = isDone ? palette.textDim : palette.textBody;
    ctx.fillText(label, textStartX, cy);

    // Subtle strikethrough for done goals
    if (isDone && label.length > 0) {
      const measuredW = ctx.measureText(label).width;
      ctx.beginPath();
      ctx.moveTo(textStartX, cy);
      ctx.lineTo(textStartX + measuredW, cy);
      ctx.lineWidth = Math.max(1, scale * 0.9);
      ctx.strokeStyle = palette.textDim;
      ctx.stroke();
    }
  });

  if (needsOverflowLine) {
    const remaining = goals.length - visibleCount;
    const overflowY = listTop + visibleCount * rowStep + itemFontSize * 0.5;
    ctx.font = makeFont(fonts.mono, Math.round(itemFontSize * 0.82), 500);
    ctx.fillStyle = palette.textMuted;
    ctx.fillText(
      translate(locale, "wallpaper.canvas.moreGoals", { count: remaining }),
      textStartX,
      overflowY
    );
  }
}

function drawCategoryLegend(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  palette: ThemePalette,
  fonts: CanvasFontFamilies,
  scale: number,
  locale: Locale,
  align: "left" | "right" = "left"
): void {
  const fontSize = Math.round(12 * scale);
  const dotR = Math.max(3, Math.round(4 * scale));
  const itemGap = Math.round(18 * scale);
  const dotGap = Math.round(7 * scale);
  const legendItems = getCategoryLegend(locale);

  ctx.save();
  ctx.font = makeFont(fonts.sans, fontSize, 500);
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";

  const widths = legendItems.map(
    (item) => dotR * 2 + dotGap + ctx.measureText(item.label).width
  );
  const totalW =
    widths.reduce((acc, w) => acc + w, 0) + itemGap * (legendItems.length - 1);

  let cursorX = align === "right" ? x - totalW : x;

  legendItems.forEach((item, idx) => {
    ctx.beginPath();
    ctx.arc(cursorX + dotR, y, dotR, 0, Math.PI * 2);
    ctx.fillStyle = palette.categories[item.key];
    ctx.fill();

    ctx.fillStyle = palette.textMuted;
    ctx.fillText(item.label, cursorX + dotR * 2 + dotGap, y);
    cursorX += widths[idx] + itemGap;
  });

  ctx.restore();
}

function drawDesktop4x3(
  ctx: CanvasRenderingContext2D,
  options: WallpaperRenderOptions,
  layout: ComputedSafeZoneLayout,
  palette: ThemePalette,
  fonts: CanvasFontFamilies,
  goalsByMonth: Map<number, YearlyGoal[]>,
  locale: Locale
): void {
  const scale = options.preset.width / 1920;
  const { contentRect } = layout;

  const timeProgress = options.now
    ? calculateYearTimeProgress(options.displayYear, options.now)
    : { percent: 0, isoWeek: 0, totalWeeks: 52 };
  const goalSummary = calculateGoalCompletion(options.goals);

  // Header area
  const hasQuote = options.showQuote && options.quote.trim().length > 0;
  const headerH = Math.round((hasQuote ? 124 : 96) * scale);
  const progressBoxW = options.showYearProgress
    ? Math.round(Math.min(460 * scale, contentRect.width * 0.31))
    : 0;

  const titleMaxW =
    contentRect.width - (progressBoxW > 0 ? progressBoxW + Math.round(28 * scale) : 0);

  // Left header: Year + Eyebrow + Optional Quote
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.font = makeFont(fonts.mono, 12 * scale, 600);
  ctx.fillStyle = palette.textMuted;
  ctx.fillText(
    translate(locale, "wallpaper.canvas.eyebrowDesktop", {
      year: options.displayYear,
    }),
    contentRect.x,
    contentRect.y
  );

  ctx.font = makeFont(fonts.serif, 50 * scale, 600);
  ctx.fillStyle = palette.textPrimary;
  ctx.fillText(
    `${options.displayYear}`,
    contentRect.x,
    contentRect.y + Math.round(18 * scale)
  );

  if (hasQuote) {
    const quoteFontSize = Math.round(17 * scale);
    ctx.font = makeFont(fonts.serif, quoteFontSize, 500, true);
    ctx.fillStyle = palette.textMuted;
    const quoteText = `“${options.quote.trim()}”`;
    const quoteLines = wrapTextWithMeasurer(
      (s) => ctx.measureText(s).width,
      quoteText,
      titleMaxW,
      2
    );
    const quoteStartY = contentRect.y + Math.round(74 * scale);
    quoteLines.forEach((line, idx) => {
      ctx.fillText(
        line,
        contentRect.x,
        quoteStartY + idx * Math.round(22 * scale)
      );
    });
  }

  // Right header: Dual Progress Box
  if (options.showYearProgress && progressBoxW > 0) {
    const boxRect: Rect = {
      x: contentRect.x + contentRect.width - progressBoxW,
      y: contentRect.y + Math.round(4 * scale),
      width: progressBoxW,
      height: Math.round(92 * scale),
    };
    drawProgressSection(
      ctx,
      boxRect,
      timeProgress.percent,
      timeProgress.isoWeek,
      timeProgress.totalWeeks,
      goalSummary.percent,
      goalSummary.completed,
      goalSummary.total,
      palette,
      fonts,
      scale,
      locale
    );
  }

  // 4×3 Month Grid
  const legendH = Math.round(28 * scale);
  const gridTop = contentRect.y + headerH + Math.round(16 * scale);
  const gridH = Math.max(120, contentRect.height - headerH - legendH - Math.round(24 * scale));
  const gap = Math.round(16 * scale);
  const cols = 4;
  const rows = 3;
  const cardW = (contentRect.width - gap * (cols - 1)) / cols;
  const cardH = (gridH - gap * (rows - 1)) / rows;

  for (let m = 1; m <= 12; m += 1) {
    const col = (m - 1) % cols;
    const row = Math.floor((m - 1) / cols);
    const rect: Rect = {
      x: contentRect.x + col * (cardW + gap),
      y: gridTop + row * (cardH + gap),
      width: cardW,
      height: cardH,
    };
    drawMonthCard(ctx, {
      rect,
      month: m,
      isCurrentMonth: m === options.currentMonth,
      goals: goalsByMonth.get(m) ?? [],
      savingLog: options.savingsByMonth[m],
      showRankBadges: options.showRankBadges,
      palette,
      fonts,
      scale,
      locale,
    });
  }

  // Footer Legend
  const footerY = contentRect.y + contentRect.height - Math.round(10 * scale);
  drawCategoryLegend(ctx, contentRect.x, footerY, palette, fonts, scale, locale, "left");

  ctx.font = makeFont(fonts.mono, 11 * scale, 500);
  ctx.fillStyle = palette.textDim;
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  ctx.fillText(
    `Chronicle Slate · ${options.preset.width}×${options.preset.height}`,
    contentRect.x + contentRect.width,
    footerY
  );
}

function drawMobileLayout(
  ctx: CanvasRenderingContext2D,
  options: WallpaperRenderOptions,
  layout: ComputedSafeZoneLayout,
  palette: ThemePalette,
  fonts: CanvasFontFamilies,
  goalsByMonth: Map<number, YearlyGoal[]>,
  locale: Locale
): void {
  const scale = options.preset.width / 1080;
  const { contentRect } = layout;

  const timeProgress = options.now
    ? calculateYearTimeProgress(options.displayYear, options.now)
    : { percent: 0, isoWeek: 0, totalWeeks: 52 };
  const goalSummary = calculateGoalCompletion(options.goals);

  const isQuarterFocus = options.mobileLayoutMode === "quarter_focus";
  const quarterInfo = getQuarterMonths(options.currentMonth);
  const hasQuote = options.showQuote && options.quote.trim().length > 0;

  let cursorY = contentRect.y;

  // Compact editorial header
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.font = makeFont(fonts.serif, (isQuarterFocus ? 52 : 44) * scale, 600);
  ctx.fillStyle = palette.textPrimary;
  ctx.fillText(
    isQuarterFocus
      ? translate(locale, "wallpaper.canvas.quarterTitle", {
          year: options.displayYear,
          quarter: quarterInfo.quarter,
        })
      : `${options.displayYear}`,
    contentRect.x,
    cursorY
  );

  // Subtle right eyebrow
  ctx.font = makeFont(fonts.mono, 13 * scale, 500);
  ctx.fillStyle = palette.textMuted;
  ctx.textAlign = "right";
  ctx.fillText(
    isQuarterFocus
      ? translate(locale, "wallpaper.canvas.quarterRange", {
          quarter: quarterInfo.quarter,
          start: formatMonthShort(locale, quarterInfo.months[0]),
          end: formatMonthShort(locale, quarterInfo.months[2]),
        })
      : translate(locale, "wallpaper.canvas.eyebrowMobile"),
    contentRect.x + contentRect.width,
    cursorY + Math.round((isQuarterFocus ? 20 : 16) * scale)
  );

  cursorY += Math.round((isQuarterFocus ? 60 : 52) * scale);

  if (hasQuote) {
    const qSize = Math.round((isQuarterFocus ? 20 : 16) * scale);
    ctx.font = makeFont(fonts.serif, qSize, 500, true);
    ctx.fillStyle = palette.textMuted;
    ctx.textAlign = "left";
    const lines = wrapTextWithMeasurer(
      (s) => ctx.measureText(s).width,
      `“${options.quote.trim()}”`,
      contentRect.width,
      2
    );
    lines.forEach((line, idx) => {
      ctx.fillText(line, contentRect.x, cursorY + idx * Math.round((qSize + 6) * scale));
    });
    cursorY += lines.length * Math.round((qSize + 6) * scale) + Math.round(12 * scale);
  }

  if (options.showYearProgress) {
    const progH = Math.round((isQuarterFocus ? 104 : 88) * scale);
    drawProgressSection(
      ctx,
      {
        x: contentRect.x,
        y: cursorY,
        width: contentRect.width,
        height: progH,
      },
      timeProgress.percent,
      timeProgress.isoWeek,
      timeProgress.totalWeeks,
      goalSummary.percent,
      goalSummary.completed,
      goalSummary.total,
      palette,
      fonts,
      scale * 1.05,
      locale,
      !isQuarterFocus
    );
    cursorY += progH + Math.round(16 * scale);
  } else {
    cursorY += Math.round(8 * scale);
  }

  const footerH = Math.round(30 * scale);
  const gridH = Math.max(200, contentRect.y + contentRect.height - cursorY - footerH);

  if (isQuarterFocus) {
    const gap = Math.round(16 * scale);
    const cardH = (gridH - gap * 2) / 3;
    quarterInfo.months.forEach((month, idx) => {
      drawMonthCard(ctx, {
        rect: {
          x: contentRect.x,
          y: cursorY + idx * (cardH + gap),
          width: contentRect.width,
          height: cardH,
        },
        month,
        isCurrentMonth: month === options.currentMonth,
        goals: goalsByMonth.get(month) ?? [],
        savingLog: options.savingsByMonth[month],
        showRankBadges: options.showRankBadges,
        palette,
        fonts,
        scale,
        locale,
        spacious: true,
      });
    });
  } else {
    // 2×6 compact grid
    const cols = 2;
    const rows = 6;
    const gapX = Math.round(12 * scale);
    const gapY = Math.round(12 * scale);
    const cardW = (contentRect.width - gapX) / cols;
    const cardH = (gridH - gapY * (rows - 1)) / rows;

    for (let m = 1; m <= 12; m += 1) {
      const col = (m - 1) % cols;
      const row = Math.floor((m - 1) / cols);
      drawMonthCard(ctx, {
        rect: {
          x: contentRect.x + col * (cardW + gapX),
          y: cursorY + row * (cardH + gapY),
          width: cardW,
          height: cardH,
        },
        month: m,
        isCurrentMonth: m === options.currentMonth,
        goals: goalsByMonth.get(m) ?? [],
        savingLog: options.savingsByMonth[m],
        showRankBadges: options.showRankBadges,
        palette,
        fonts,
        scale,
        locale,
        compact: true,
      });
    }
  }

  drawCategoryLegend(
    ctx,
    contentRect.x,
    contentRect.y + contentRect.height - Math.round(10 * scale),
    palette,
    fonts,
    scale * 0.95,
    locale,
    "left"
  );
}

function drawFoldCover(
  ctx: CanvasRenderingContext2D,
  options: WallpaperRenderOptions,
  layout: ComputedSafeZoneLayout,
  palette: ThemePalette,
  fonts: CanvasFontFamilies,
  goalsByMonth: Map<number, YearlyGoal[]>,
  locale: Locale
): void {
  const scale = options.preset.width / 904;
  const { contentRect } = layout;

  const timeProgress = options.now
    ? calculateYearTimeProgress(options.displayYear, options.now)
    : { percent: 0, isoWeek: 0, totalWeeks: 52 };
  const goalSummary = calculateGoalCompletion(options.goals);

  let cursorY = contentRect.y;

  // Editorial Year Header
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.font = makeFont(fonts.mono, 14 * scale, 600);
  ctx.fillStyle = palette.textMuted;
  ctx.fillText("CHRONICLE · FOLD COVER", contentRect.x, cursorY);

  cursorY += Math.round(24 * scale);
  ctx.font = makeFont(fonts.serif, 64 * scale, 600);
  ctx.fillStyle = palette.textPrimary;
  ctx.fillText(`${options.displayYear}`, contentRect.x, cursorY);

  cursorY += Math.round(74 * scale);

  if (options.showQuote && options.quote.trim().length > 0) {
    const qSize = Math.round(21 * scale);
    ctx.font = makeFont(fonts.serif, qSize, 500, true);
    ctx.fillStyle = palette.textMuted;
    const lines = wrapTextWithMeasurer(
      (s) => ctx.measureText(s).width,
      `“${options.quote.trim()}”`,
      contentRect.width,
      3
    );
    lines.forEach((line, idx) => {
      ctx.fillText(line, contentRect.x, cursorY + idx * Math.round(28 * scale));
    });
    cursorY += lines.length * Math.round(28 * scale) + Math.round(20 * scale);
  }

  // Year Progress Card
  if (options.showYearProgress) {
    const progH = Math.round(126 * scale);
    drawProgressSection(
      ctx,
      {
        x: contentRect.x,
        y: cursorY,
        width: contentRect.width,
        height: progH,
      },
      timeProgress.percent,
      timeProgress.isoWeek,
      timeProgress.totalWeeks,
      goalSummary.percent,
      goalSummary.completed,
      goalSummary.total,
      palette,
      fonts,
      scale * 1.15,
      locale
    );
    cursorY += progH + Math.round(22 * scale);
  }

  // Bottom mini 12-month bar height reserve
  const matrixH = Math.round(92 * scale);
  const sectionGap = Math.round(22 * scale);
  const remainingH = Math.max(
    360,
    contentRect.y + contentRect.height - cursorY - matrixH - sectionGap
  );

  // Current Month Focus Card (52% of remaining height)
  const currentMonthH = Math.round(remainingH * 0.52);
  drawMonthCard(ctx, {
    rect: {
      x: contentRect.x,
      y: cursorY,
      width: contentRect.width,
      height: currentMonthH,
    },
    month: options.currentMonth,
    isCurrentMonth: true,
    goals: goalsByMonth.get(options.currentMonth) ?? [],
    savingLog: options.savingsByMonth[options.currentMonth],
    showRankBadges: options.showRankBadges,
    palette,
    fonts,
    scale: scale * 1.05,
    locale,
    spacious: true,
  });

  cursorY += currentMonthH + sectionGap;

  // 3 Nearest Upcoming Goals Card
  const upcomingH = Math.max(180, remainingH - currentMonthH - sectionGap);
  const upcomingRect: Rect = {
    x: contentRect.x,
    y: cursorY,
    width: contentRect.width,
    height: upcomingH,
  };
  drawCardFrame(ctx, upcomingRect, Math.round(12 * scale), palette, Math.max(1, scale));

  const padX = Math.round(24 * scale);
  const padY = Math.round(20 * scale);
  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  ctx.font = makeFont(fonts.sans, 22 * scale, 700);
  ctx.fillStyle = palette.textPrimary;
  ctx.fillText(
    translate(locale, "wallpaper.canvas.upcomingTitle"),
    upcomingRect.x + padX,
    upcomingRect.y + padY
  );

  const divY = upcomingRect.y + padY + Math.round(36 * scale);
  ctx.beginPath();
  ctx.moveTo(upcomingRect.x + padX, divY);
  ctx.lineTo(upcomingRect.x + upcomingRect.width - padX, divY);
  ctx.lineWidth = Math.max(1, scale);
  ctx.strokeStyle = palette.divider;
  ctx.stroke();

  const upcoming = selectUpcomingGoals(options.goals, options.currentMonth, 3);
  const listY = divY + Math.round(18 * scale);
  const slotH = Math.max(46 * scale, (upcomingRect.y + upcomingRect.height - padY - listY) / 3);

  if (upcoming.length === 0) {
    ctx.font = makeFont(fonts.sans, 18 * scale, 400);
    ctx.fillStyle = palette.textDim;
    ctx.fillText(
      translate(locale, "wallpaper.canvas.noGoalsYear"),
      upcomingRect.x + padX,
      listY
    );
  } else {
    upcoming.forEach((goal, idx) => {
      const rowY = listY + idx * slotH;
      const centerY = rowY + Math.round(18 * scale);

      // Month pill
      const mText = formatMonthShort(locale, goal.month);
      ctx.font = makeFont(fonts.mono, 15 * scale, 600);
      const pillW = Math.round(52 * scale);
      const pillH = Math.round(28 * scale);
      drawRoundedRectPath(
        ctx,
        upcomingRect.x + padX,
        centerY - pillH / 2,
        pillW,
        pillH,
        Math.round(5 * scale)
      );
      ctx.fillStyle = palette.pillBg;
      ctx.fill();
      ctx.fillStyle = palette.pillText;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(mText, upcomingRect.x + padX + pillW / 2, centerY);

      // Category dot
      const dotX = upcomingRect.x + padX + pillW + Math.round(14 * scale);
      const dotR = Math.round(5 * scale);
      ctx.beginPath();
      ctx.arc(dotX + dotR, centerY, dotR, 0, Math.PI * 2);
      ctx.fillStyle = palette.categories[goal.category] ?? palette.categories.other;
      ctx.fill();

      // Truncated goal title
      const textX = dotX + dotR * 2 + Math.round(12 * scale);
      const maxW = upcomingRect.x + upcomingRect.width - padX - textX;
      ctx.font = makeFont(fonts.sans, 20 * scale, 500);
      ctx.fillStyle = goal.status === "done" ? palette.textDim : palette.textBody;
      ctx.textAlign = "left";
      ctx.fillText(truncateText(ctx, goal.title, maxW), textX, centerY);
    });
  }

  // Bottom 12-month compact pulse matrix
  const matrixY = contentRect.y + contentRect.height - matrixH;
  const matrixRect: Rect = {
    x: contentRect.x,
    y: matrixY,
    width: contentRect.width,
    height: matrixH,
  };
  drawCardFrame(ctx, matrixRect, Math.round(10 * scale), palette, Math.max(1, scale));

  const cellPad = Math.round(16 * scale);
  const cellGap = Math.round(6 * scale);
  const cellW = (matrixRect.width - cellPad * 2 - cellGap * 11) / 12;
  const dotY = matrixRect.y + Math.round(30 * scale);
  const lblY = matrixRect.y + Math.round(62 * scale);

  for (let m = 1; m <= 12; m += 1) {
    const cx = matrixRect.x + cellPad + (m - 1) * (cellW + cellGap) + cellW / 2;
    const mGoals = goalsByMonth.get(m) ?? [];
    const mDone = mGoals.filter((g) => g.status === "done").length;
    const allDone = mGoals.length > 0 && mDone === mGoals.length;

    ctx.beginPath();
    ctx.arc(
      cx,
      dotY,
      Math.round((m === options.currentMonth ? 7 : 5) * scale),
      0,
      Math.PI * 2
    );
    ctx.fillStyle = allDone
      ? palette.categories.health
      : m === options.currentMonth
        ? palette.textPrimary
        : mGoals.length > 0
          ? palette.categories.study
          : palette.progressTrack;
    ctx.fill();

    ctx.font = makeFont(fonts.mono, 13 * scale, m === options.currentMonth ? 700 : 500);
    ctx.fillStyle = m === options.currentMonth ? palette.textPrimary : palette.textMuted;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(formatMonthShort(locale, m), cx, lblY);
  }
}

function drawFoldInnerSplit(
  ctx: CanvasRenderingContext2D,
  options: WallpaperRenderOptions,
  layout: ComputedSafeZoneLayout,
  palette: ThemePalette,
  fonts: CanvasFontFamilies,
  goalsByMonth: Map<number, YearlyGoal[]>,
  locale: Locale
): void {
  const scale = options.preset.width / 1812;
  const leftHalf = layout.leftHalfRect ?? layout.contentRect;
  const rightHalf = layout.rightHalfRect ?? layout.contentRect;

  const timeProgress = options.now
    ? calculateYearTimeProgress(options.displayYear, options.now)
    : { percent: 0, isoWeek: 0, totalWeeks: 52 };
  const goalSummary = calculateGoalCompletion(options.goals);

  // Split header across left & right halves so NOTHING crosses the 5% center hinge gutter!
  const hasQuote = options.showQuote && options.quote.trim().length > 0;
  const headerH = Math.round((hasQuote ? 172 : 124) * scale);

  // Left half header: Eyebrow + Year + Optional Quote
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.font = makeFont(fonts.mono, 14 * scale, 600);
  ctx.fillStyle = palette.textMuted;
  ctx.fillText("CHRONICLE · FOLD INNER", leftHalf.x, leftHalf.y);

  ctx.font = makeFont(fonts.serif, 64 * scale, 600);
  ctx.fillStyle = palette.textPrimary;
  ctx.fillText(`${options.displayYear}`, leftHalf.x, leftHalf.y + Math.round(22 * scale));

  if (hasQuote) {
    const qSize = Math.round(20 * scale);
    ctx.font = makeFont(fonts.serif, qSize, 500, true);
    ctx.fillStyle = palette.textMuted;
    const lines = wrapTextWithMeasurer(
      (s) => ctx.measureText(s).width,
      `“${options.quote.trim()}”`,
      leftHalf.width,
      2
    );
    const quoteY = leftHalf.y + Math.round(98 * scale);
    lines.forEach((line, idx) => {
      ctx.fillText(line, leftHalf.x, quoteY + idx * Math.round(26 * scale));
    });
  }

  // Right half header: Progress box + category legend
  if (options.showYearProgress) {
    const progRect: Rect = {
      x: rightHalf.x,
      y: rightHalf.y + Math.round(6 * scale),
      width: rightHalf.width,
      height: Math.round(112 * scale),
    };
    drawProgressSection(
      ctx,
      progRect,
      timeProgress.percent,
      timeProgress.isoWeek,
      timeProgress.totalWeeks,
      goalSummary.percent,
      goalSummary.completed,
      goalSummary.total,
      palette,
      fonts,
      scale * 1.15,
      locale
    );
  }

  drawCategoryLegend(
    ctx,
    rightHalf.x + rightHalf.width,
    rightHalf.y + headerH - Math.round(16 * scale),
    palette,
    fonts,
    scale * 1.05,
    locale,
    "right"
  );

  // Split 4×3 grid -> 2×3 in leftHalf and 2×3 in rightHalf (preserving 5% center hinge gutter)
  const gridTop = leftHalf.y + headerH + Math.round(20 * scale);
  const gridH = Math.max(300, leftHalf.y + leftHalf.height - gridTop);
  const gap = Math.round(18 * scale);
  const rows = 3;
  const colsPerHalf = 2;

  const leftCardW = (leftHalf.width - gap) / colsPerHalf;
  const rightCardW = (rightHalf.width - gap) / colsPerHalf;
  const cardH = (gridH - gap * (rows - 1)) / rows;

  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      const month = row * 4 + col + 1;
      const isRightSide = col >= 2;
      const localCol = isRightSide ? col - 2 : col;
      const half = isRightSide ? rightHalf : leftHalf;
      const cardW = isRightSide ? rightCardW : leftCardW;

      const rect: Rect = {
        x: half.x + localCol * (cardW + gap),
        y: gridTop + row * (cardH + gap),
        width: cardW,
        height: cardH,
      };

      drawMonthCard(ctx, {
        rect,
        month,
        isCurrentMonth: month === options.currentMonth,
        goals: goalsByMonth.get(month) ?? [],
        savingLog: options.savingsByMonth[month],
        showRankBadges: options.showRankBadges,
        palette,
        fonts,
        scale: scale * 1.12,
        locale,
      });
    }
  }
}

function getLocalizedGuideLabel(
  guideId: string,
  fallback: string,
  preset: WallpaperPreset,
  locale: Locale
): string {
  switch (guideId) {
    case "desktop_icons":
      return translate(locale, "wallpaper.guide.desktopIcons", {
        pct: Math.round(preset.safeZone.leftPct * 100),
      });
    case "taskbar":
      return translate(locale, "wallpaper.guide.taskbar", {
        pct: Math.round(preset.safeZone.bottomPct * 100),
      });
    case "lockscreen_clock":
      return translate(locale, "wallpaper.guide.lockscreenClock", {
        pct: Math.round(preset.safeZone.topPct * 100),
      });
    case "mobile_dock":
      return translate(locale, "wallpaper.guide.mobileDock", {
        pct: Math.round(preset.safeZone.bottomPct * 100),
      });
    case "fold_hinge":
      return translate(locale, "wallpaper.guide.foldHinge", {
        pct: Math.round((preset.safeZone.centerGutterPct ?? 0.05) * 100),
      });
    case "fold_dock":
      return translate(locale, "wallpaper.guide.foldDock", {
        pct: Math.round(preset.safeZone.bottomPct * 100),
      });
    default:
      return fallback;
  }
}

function drawSafeZoneOverlay(
  ctx: CanvasRenderingContext2D,
  options: WallpaperRenderOptions,
  layout: ComputedSafeZoneLayout,
  fonts: CanvasFontFamilies,
  locale: Locale
): void {
  const { width, height } = options.preset;
  const scale = Math.min(width, height) / 1080;

  ctx.save();

  // Draw dashed content boundary
  const drawDashedFrame = (r: Rect) => {
    ctx.save();
    ctx.setLineDash([Math.round(10 * scale), Math.round(7 * scale)]);
    ctx.lineWidth = Math.max(1.5, 2 * scale);
    ctx.strokeStyle = "rgba(134, 239, 172, 0.72)";
    ctx.strokeRect(r.x, r.y, r.width, r.height);
    ctx.restore();
  };

  if (layout.leftHalfRect && layout.rightHalfRect) {
    drawDashedFrame(layout.leftHalfRect);
    drawDashedFrame(layout.rightHalfRect);
  } else {
    drawDashedFrame(layout.contentRect);
  }

  // Draw each unsafe/reserved guide region (taskbar, desktop icons, lockscreen clock, dock, Fold hinge)
  for (const guide of layout.guides) {
    const isDanger = guide.tone === "danger";
    const fill = isDanger
      ? "rgba(239, 68, 68, 0.16)"
      : "rgba(245, 158, 11, 0.16)";
    const stroke = isDanger
      ? "rgba(248, 113, 113, 0.88)"
      : "rgba(251, 191, 36, 0.88)";
    const labelBg = isDanger
      ? "rgba(127, 29, 29, 0.9)"
      : "rgba(120, 53, 15, 0.9)";

    ctx.fillStyle = fill;
    ctx.fillRect(guide.rect.x, guide.rect.y, guide.rect.width, guide.rect.height);

    ctx.save();
    ctx.setLineDash([Math.round(8 * scale), Math.round(6 * scale)]);
    ctx.lineWidth = Math.max(1.5, 2 * scale);
    ctx.strokeStyle = stroke;
    ctx.strokeRect(
      guide.rect.x + 1,
      guide.rect.y + 1,
      Math.max(0, guide.rect.width - 2),
      Math.max(0, guide.rect.height - 2)
    );
    ctx.restore();

    // Label pill centered inside guide
    const guideLabel = getLocalizedGuideLabel(
      guide.id,
      guide.label,
      options.preset,
      locale
    );
    const isVerticalStrip = guide.rect.height > guide.rect.width * 2.2;
    const fontSize = Math.round(14 * scale);
    ctx.save();
    ctx.font = makeFont(fonts.mono, fontSize, 600);
    const textW = ctx.measureText(guideLabel).width;
    const padX = Math.round(12 * scale);
    const padY = Math.round(6 * scale);
    const pillW = textW + padX * 2;
    const pillH = fontSize + padY * 2;

    const cx = guide.rect.x + guide.rect.width / 2;
    const cy = guide.rect.y + guide.rect.height / 2;

    ctx.translate(cx, cy);
    if (isVerticalStrip) {
      ctx.rotate(-Math.PI / 2);
    }

    drawRoundedRectPath(ctx, -pillW / 2, -pillH / 2, pillW, pillH, Math.round(6 * scale));
    ctx.fillStyle = labelBg;
    ctx.fill();
    ctx.lineWidth = Math.max(1, scale);
    ctx.strokeStyle = stroke;
    ctx.stroke();

    ctx.fillStyle = "#FFFFFF";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(guideLabel, 0, 0.5);
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Pure client-side HTML5 Canvas 2D renderer.
 * Waits for `document.fonts.ready` so Playfair Display, Raleway, and Red Hat Mono
 * render crisply before drawing.
 */
export async function renderWallpaper(
  canvas: HTMLCanvasElement,
  options: WallpaperRenderOptions
): Promise<void> {
  if (typeof document !== "undefined" && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback fonts if FontFaceSet rejects
    }
  }

  const { width, height } = options.preset;
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const locale: Locale = options.locale ?? "en";
  const palette = getThemePalette(options.theme, locale);
  const fonts = resolveCanvasFonts();
  const layout = computeSafeZoneLayout(
    options.preset,
    options.safeZoneReservations
  );

  const goalsByMonth = new Map<number, YearlyGoal[]>();
  for (let m = 1; m <= 12; m += 1) {
    goalsByMonth.set(m, []);
  }
  for (const goal of options.goals) {
    const bucket = goalsByMonth.get(goal.month);
    if (bucket) bucket.push(goal);
  }

  drawBackground(ctx, options, palette);

  if (options.preset.layoutKind === "desktop_4x3") {
    drawDesktop4x3(ctx, options, layout, palette, fonts, goalsByMonth, locale);
  } else if (options.preset.layoutKind === "mobile_2x6") {
    drawMobileLayout(ctx, options, layout, palette, fonts, goalsByMonth, locale);
  } else if (options.preset.layoutKind === "fold_cover") {
    drawFoldCover(ctx, options, layout, palette, fonts, goalsByMonth, locale);
  } else {
    drawFoldInnerSplit(ctx, options, layout, palette, fonts, goalsByMonth, locale);
  }

  // Safe Zone guide overlay is preview-only; ALWAYS disabled on PNG export!
  if (options.showSafeZone) {
    drawSafeZoneOverlay(ctx, options, layout, fonts, locale);
  }
}

/**
 * Renders the wallpaper to an offscreen canvas at exact native resolution with
 * `showSafeZone: false`, converts to PNG via `canvas.toBlob('image/png')`, and
 * triggers a browser download named `chronicle-{year}-{presetId}.png`.
 */
export async function exportWallpaperPng(
  options: WallpaperRenderOptions
): Promise<string> {
  const exportCanvas = document.createElement("canvas");
  exportCanvas.width = options.preset.width;
  exportCanvas.height = options.preset.height;

  // MANDATORY: Always force showSafeZone: false on export
  await renderWallpaper(exportCanvas, {
    ...options,
    showSafeZone: false,
  });

  const filename = `chronicle-${options.displayYear}-${options.preset.id}.png`;

  const blob = await new Promise<Blob | null>((resolve) => {
    exportCanvas.toBlob((result) => resolve(result), "image/png");
  });

  if (!blob) {
    throw new Error(translate(options.locale ?? "en", "wallpaper.canvas.errBlob"));
  }

  const downloadUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = downloadUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  // Defer revocation slightly so the browser starts saving the blob
  window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1500);
  return filename;
}
