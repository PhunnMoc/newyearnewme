"use client";

import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Columns2,
  Download,
  ImagePlus,
  Monitor,
  RectangleVertical,
  RotateCcw,
  ShieldAlert,
  Smartphone,
  Sparkles,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from "react";
import { useLocale } from "@/contexts/LocaleContext";
import { useClientNow, useYear } from "@/contexts/YearContext";
import type { TranslationKey } from "@/i18n";
import {
  DEFAULT_SAFE_ZONE_RESERVATIONS,
  DEVICE_GROUPS,
  getDeviceGroupById,
  getPresetById,
  type DeviceGroupId,
  type MobileLayoutMode,
  type SafeZoneReservationOptions,
  type WallpaperPresetId,
  type WallpaperTheme,
} from "./presets";
import {
  exportWallpaperPng,
  renderWallpaper,
  type WallpaperRenderOptions,
} from "./renderer";
import { useWallpaperData } from "./useWallpaperData";

const DEVICE_ICONS: Record<DeviceGroupId, LucideIcon> = {
  desktop: Monitor,
  mobile: Smartphone,
  fold_cover: RectangleVertical,
  fold_inner: Columns2,
};

const DEVICE_GROUP_LABEL_KEYS: Record<DeviceGroupId, TranslationKey> = {
  desktop: "wallpaper.device.desktop",
  mobile: "wallpaper.device.mobile",
  fold_cover: "wallpaper.device.fold_cover",
  fold_inner: "wallpaper.device.fold_inner",
};

const PRESET_SAFE_ZONE_NOTE_KEYS: Record<WallpaperPresetId, TranslationKey> = {
  desktop_fhd: "wallpaper.note.desktop",
  desktop_qhd: "wallpaper.note.desktop",
  desktop_4k: "wallpaper.note.desktop",
  mobile_9_16: "wallpaper.note.mobile16",
  mobile_9_20: "wallpaper.note.mobile20",
  fold_cover_21_9: "wallpaper.note.foldCover",
  fold_inner_6_5: "wallpaper.note.foldInner",
};

const QUOTE_PRESET_KEYS: ReadonlyArray<{
  id: "small_steps" | "discipline" | "one_percent";
  labelKey: TranslationKey;
  textKey: TranslationKey;
}> = [
  {
    id: "small_steps",
    labelKey: "wallpaper.quote.smallStepsLabel",
    textKey: "wallpaper.quote.smallStepsText",
  },
  {
    id: "discipline",
    labelKey: "wallpaper.quote.disciplineLabel",
    textKey: "wallpaper.quote.disciplineText",
  },
  {
    id: "one_percent",
    labelKey: "wallpaper.quote.onePercentLabel",
    textKey: "wallpaper.quote.onePercentText",
  },
];

const THEME_OPTIONS: ReadonlyArray<{
  id: WallpaperTheme;
  labelKey: TranslationKey;
}> = [
  { id: "dark_pastel", labelKey: "wallpaper.themeDark" },
  { id: "light_pastel", labelKey: "wallpaper.themeLight" },
  { id: "photo_overlay", labelKey: "wallpaper.themePhoto" },
];

interface LoadedPhoto {
  image: HTMLImageElement;
  name: string;
  objectUrl: string;
}

interface ToggleRowProps {
  id: string;
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

function ToggleRow({
  id,
  label,
  description,
  checked,
  onChange,
}: ToggleRowProps) {
  return (
    <div className="flex items-start justify-between gap-3 py-2">
      <label htmlFor={id} className="cursor-pointer select-none">
        <span className="block text-sm font-medium text-on-surface">
          {label}
        </span>
        {description && (
          <span className="mt-0.5 block text-xs text-on-surface-variant">
            {description}
          </span>
        )}
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors duration-150 cursor-pointer ${
          checked
            ? "border-primary bg-primary"
            : "border-outline-variant bg-surface-high"
        }`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 rounded-full transition-transform duration-150 ${
            checked
              ? "translate-x-4 bg-on-primary"
              : "translate-x-0.5 bg-on-surface-variant"
          }`}
        />
      </button>
    </div>
  );
}

export function WallpaperStudio() {
  const { locale, t } = useLocale();
  const { year } = useYear();
  const clientNow = useClientNow();

  // Studio customization state
  const [presetId, setPresetId] = useState<WallpaperPresetId>("desktop_fhd");
  const [theme, setTheme] = useState<WallpaperTheme>("dark_pastel");
  const [customYear, setCustomYear] = useState<number | null>(null);
  const [showQuote, setShowQuote] = useState(true);
  const [selectedQuotePresetId, setSelectedQuotePresetId] = useState<
    "small_steps" | "discipline" | "one_percent" | null
  >("small_steps");
  const [customQuote, setCustomQuote] = useState("");
  const [showSafeZone, setShowSafeZone] = useState(true);
  const [safeZoneReservations, setSafeZoneReservations] =
    useState<SafeZoneReservationOptions>(DEFAULT_SAFE_ZONE_RESERVATIONS);
  const [showYearProgress, setShowYearProgress] = useState(true);
  const [showRankBadges, setShowRankBadges] = useState(true);
  const [mobileLayoutMode, setMobileLayoutMode] =
    useState<MobileLayoutMode>("grid_2x6");

  // Photo Overlay state (100% client-side)
  const [photo, setPhoto] = useState<LoadedPhoto | null>(null);
  const [photoBlurPx, setPhotoBlurPx] = useState(6);
  const [photoScrimPct, setPhotoScrimPct] = useState(48);
  const [photoError, setPhotoError] = useState<string | null>(null);

  // Export state
  const [exporting, setExporting] = useState(false);
  const [exportMessage, setExportMessage] = useState<string | null>(null);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const photoUrlRef = useRef<string | null>(null);

  const displayYear = customYear ?? year;
  const currentMonth = clientNow ? clientNow.getMonth() + 1 : 1;
  const preset = getPresetById(presetId);
  const activeDeviceGroup = getDeviceGroupById(preset.deviceGroup);

  const quote = useMemo(() => {
    if (selectedQuotePresetId) {
      const chip = QUOTE_PRESET_KEYS.find((c) => c.id === selectedQuotePresetId);
      if (chip) return t(chip.textKey);
    }
    return customQuote;
  }, [selectedQuotePresetId, customQuote, t]);

  const { goals, savings, savingsByMonth, loading, source } =
    useWallpaperData(displayYear);

  // Clean up object URL on unmount only
  useEffect(() => {
    return () => {
      if (photoUrlRef.current) {
        URL.revokeObjectURL(photoUrlRef.current);
        photoUrlRef.current = null;
      }
    };
  }, []);

  const renderOptions: WallpaperRenderOptions = useMemo(
    () => ({
      preset: getPresetById(presetId),
      theme,
      locale,
      displayYear,
      currentMonth,
      now: clientNow,
      goals,
      savingsByMonth,
      showQuote,
      quote,
      showSafeZone,
      safeZoneReservations,
      showYearProgress,
      showRankBadges,
      mobileLayoutMode,
      photoImage: photo?.image ?? null,
      photoBlurPx,
      photoScrimPct,
    }),
    [
      clientNow,
      currentMonth,
      displayYear,
      goals,
      locale,
      mobileLayoutMode,
      photo,
      photoBlurPx,
      photoScrimPct,
      presetId,
      quote,
      safeZoneReservations,
      savingsByMonth,
      showQuote,
      showRankBadges,
      showSafeZone,
      showYearProgress,
      theme,
    ]
  );

  // Redraw preview canvas whenever options or live data change
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;

    let cancelled = false;
    const frameId = window.requestAnimationFrame(() => {
      if (cancelled) return;
      void renderWallpaper(canvas, renderOptions);
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frameId);
    };
  }, [renderOptions]);

  const handleSelectDeviceGroup = (groupId: DeviceGroupId) => {
    const group = getDeviceGroupById(groupId);
    setPresetId(group.defaultPresetId);
    setExportMessage(null);
  };

  const handlePhotoSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setPhotoError(t("wallpaper.errInvalidPhoto"));
      return;
    }

    setPhotoError(null);
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      if (photoUrlRef.current) {
        URL.revokeObjectURL(photoUrlRef.current);
      }
      photoUrlRef.current = objectUrl;
      setPhoto({ image: img, name: file.name, objectUrl });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      setPhotoError(t("wallpaper.errReadPhoto"));
    };
    img.src = objectUrl;
  };

  const handleClearPhoto = () => {
    if (photoUrlRef.current) {
      URL.revokeObjectURL(photoUrlRef.current);
      photoUrlRef.current = null;
    }
    setPhoto(null);
    setPhotoError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleReset = () => {
    setPresetId("desktop_fhd");
    setTheme("dark_pastel");
    setCustomYear(null);
    setShowQuote(true);
    setSelectedQuotePresetId("small_steps");
    setCustomQuote("");
    setShowSafeZone(true);
    setSafeZoneReservations(DEFAULT_SAFE_ZONE_RESERVATIONS);
    setShowYearProgress(true);
    setShowRankBadges(true);
    setMobileLayoutMode("grid_2x6");
    setPhotoBlurPx(6);
    setPhotoScrimPct(48);
    setExportMessage(null);
    handleClearPhoto();
  };

  const handleExport = async () => {
    if (exporting) return;
    setExporting(true);
    setExportMessage(null);
    try {
      const filename = await exportWallpaperPng(renderOptions);
      setExportMessage(t("wallpaper.downloaded", { filename }));
    } catch (err) {
      setExportMessage(
        err instanceof Error ? err.message : t("wallpaper.exportFailed")
      );
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Contextual Detail Header matching Stitch 08_web_wallpaper_studio */}
      <header className="flex flex-col gap-4 pb-6 border-b border-outline-variant">
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-on-surface-variant transition-colors duration-120 hover:text-on-surface"
          >
            <ArrowLeft className="h-4 w-4" />
            {t("wallpaper.backHome")}
          </Link>
          {exportMessage && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--pastel-green-bg)] px-3 py-1 text-xs font-semibold text-[var(--pastel-green-fg)]">
              <Check className="h-3.5 w-3.5" />
              {exportMessage}
            </span>
          )}
        </div>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="font-editorial text-[28px] leading-[36px] md:text-[40px] md:leading-[48px] font-semibold tracking-tight text-on-surface">
              {t("wallpaper.title")}
            </h1>
            <p className="text-sm text-on-surface-variant">
              {t("wallpaper.subtitle")}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExport}
              disabled={exporting}
              className="inline-flex items-center justify-center gap-2 rounded bg-primary px-4 py-2 text-[13px] font-semibold text-on-primary transition-opacity duration-120 hover:opacity-90 disabled:opacity-60 cursor-pointer"
            >
              <Download className="h-4 w-4" />
              {exporting ? t("wallpaper.exportingPng") : t("wallpaper.exportPng")}
            </button>
          </div>
        </div>
      </header>

      {/* Two-Column 8/4 Studio Workspace matching Stitch */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
        {/* Left/Main Live Preview Canvas (8 cols) */}
        <section className="xl:col-span-8 flex min-w-0 flex-col gap-4">
          {/* Preview Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-outline-variant bg-surface-low px-4 py-2.5">
            {/* Device Tabs */}
            <div
              role="tablist"
              aria-label={t("wallpaper.deviceTabsAria")}
              className="flex flex-wrap items-center gap-1"
            >
              {DEVICE_GROUPS.map((group) => {
                const Icon = DEVICE_ICONS[group.id];
                const isActive = preset.deviceGroup === group.id;
                return (
                  <button
                    key={group.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => handleSelectDeviceGroup(group.id)}
                    className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-semibold transition-colors duration-120 cursor-pointer ${
                      isActive
                        ? "bg-surface-highest text-on-surface border border-outline-variant"
                        : "border border-transparent text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{t(DEVICE_GROUP_LABEL_KEYS[group.id])}</span>
                  </button>
                );
              })}
            </div>

            {/* Theme Tabs + Resolution Label */}
            <div className="flex flex-wrap items-center gap-3">
              <div
                role="group"
                aria-label={t("wallpaper.themeTabsAria")}
                className="flex items-center gap-1"
              >
                {THEME_OPTIONS.map((opt) => {
                  const active = theme === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setTheme(opt.id)}
                      className={`rounded px-2.5 py-1 text-xs font-semibold transition-colors duration-120 cursor-pointer ${
                        active
                          ? "bg-surface-highest text-on-surface border border-outline-variant"
                          : "border border-transparent text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
                      }`}
                    >
                      {t(opt.labelKey)}
                    </button>
                  );
                })}
              </div>
              <span className="tabular-metric text-xs text-on-surface-variant">
                {preset.width} × {preset.height}
              </span>
            </div>
          </div>

          {/* Preview Stage */}
          <div className="relative flex min-h-[480px] flex-1 flex-col items-center justify-center rounded-lg border border-outline-variant bg-surface-lowest p-6">
            <div className="flex w-full items-center justify-center overflow-hidden">
              <canvas
                ref={previewCanvasRef}
                aria-label={t("wallpaper.canvasAria", {
                  preset: preset.label,
                  year: displayYear,
                })}
                className="max-h-[64vh] max-w-full rounded-md border border-outline-variant object-contain"
                style={{
                  aspectRatio: `${preset.width} / ${preset.height}`,
                }}
              />
            </div>

            {showSafeZone && (
              <div className="mt-4 inline-flex items-center gap-1.5 rounded border border-outline-variant bg-surface-low px-2.5 py-1 text-[11px] text-on-surface-variant">
                <ShieldAlert className="h-3.5 w-3.5 text-cat-study" />
                <span>
                  {t("wallpaper.safeZoneAutoHide", {
                    note: t(PRESET_SAFE_ZONE_NOTE_KEYS[preset.id]),
                  })}
                </span>
              </div>
            )}
          </div>

          {/* Quick Info Strip below Preview matching Stitch */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-on-surface-variant">
            <span>{t("wallpaper.tip")}</span>
            <div className="flex items-center gap-2 shrink-0">
              <span className="tabular-metric text-[11px] text-outline">
                {loading
                  ? t("wallpaper.syncing")
                  : t("wallpaper.dataSummary", {
                      goals: goals.length,
                      savings: savings.length,
                    })}
              </span>
              <span className="tabular-metric text-xs text-on-surface-variant">
                PNG · sRGB
              </span>
            </div>
          </div>
        </section>

        {/* Right Inspector Panel (4 cols) matching Stitch */}
        <aside className="xl:col-span-4 flex flex-col justify-between gap-5 rounded-lg border border-outline-variant bg-surface-low p-4">
          <div className="space-y-5">
            {/* Section 1: Year & Quote */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-outline">
                  {t("wallpaper.sectionYearQuote")}
                </h2>
                <span className="tabular-metric text-[11px] text-outline">
                  {source === "firestore"
                    ? t("common.firestoreLive")
                    : t("common.localPreview")}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <label
                  htmlFor="wallpaper-year"
                  className="text-sm font-medium text-on-surface"
                >
                  {t("wallpaper.displayYear")}
                </label>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label={t("wallpaper.decYear")}
                    onClick={() =>
                      setCustomYear(Math.max(2020, displayYear - 1))
                    }
                    className="h-8 w-8 rounded border border-outline-variant bg-surface-low text-sm font-semibold text-on-surface hover:bg-surface-high cursor-pointer"
                  >
                    −
                  </button>
                  <input
                    id="wallpaper-year"
                    type="number"
                    min={2020}
                    max={2099}
                    value={displayYear}
                    onChange={(e) => {
                      const parsed = Number.parseInt(e.target.value, 10);
                      if (!Number.isNaN(parsed)) {
                        setCustomYear(Math.min(2099, Math.max(2020, parsed)));
                      }
                    }}
                    className="tabular-metric h-8 w-20 rounded border border-outline-variant bg-surface-low px-2 text-center text-sm font-semibold text-on-surface focus:border-outline focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label={t("wallpaper.incYear")}
                    onClick={() =>
                      setCustomYear(Math.min(2099, displayYear + 1))
                    }
                    className="h-8 w-8 rounded border border-outline-variant bg-surface-low text-sm font-semibold text-on-surface hover:bg-surface-high cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              <ToggleRow
                id="toggle-show-quote"
                label={t("wallpaper.showQuote")}
                checked={showQuote}
                onChange={setShowQuote}
              />

              <div className="space-y-2">
                <textarea
                  aria-label={t("wallpaper.quoteAria")}
                  rows={2}
                  disabled={!showQuote}
                  value={quote}
                  onChange={(e) => {
                    setSelectedQuotePresetId(null);
                    setCustomQuote(e.target.value);
                  }}
                  placeholder={t("wallpaper.quotePlaceholder")}
                  className="font-editorial w-full resize-none rounded border border-outline-variant bg-surface-low px-3 py-2 text-sm italic text-on-surface placeholder:text-outline focus:border-outline focus:outline-none disabled:opacity-50"
                />

                <div className="flex flex-wrap gap-1.5">
                  {QUOTE_PRESET_KEYS.map((chip) => {
                    const chipText = t(chip.textKey);
                    const isSelected =
                      selectedQuotePresetId === chip.id ||
                      quote.trim() === chipText;
                    return (
                      <button
                        key={chip.id}
                        type="button"
                        disabled={!showQuote}
                        onClick={() => {
                          setSelectedQuotePresetId(chip.id);
                          setCustomQuote(chipText);
                        }}
                        className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-medium transition-colors duration-150 cursor-pointer disabled:opacity-40 ${
                          isSelected
                            ? "border-primary bg-surface-high text-on-surface"
                            : "border-outline-variant bg-surface-low text-on-surface-variant hover:border-outline hover:text-on-surface"
                        }`}
                      >
                        <Sparkles className="h-3 w-3" />
                        {t(chip.labelKey)}
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Section 2: Background Photo & Blur (Photo Overlay only) */}
            {theme === "photo_overlay" && (
              <section className="space-y-3 border-t border-outline-variant pt-5">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-outline">
                  {t("wallpaper.sectionPhoto")}
                </h2>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoSelect}
                  className="sr-only"
                  id="wallpaper-photo-input"
                />

                <div className="flex items-center gap-2">
                  <label
                    htmlFor="wallpaper-photo-input"
                    className="flex flex-1 items-center justify-center gap-2 rounded border border-dashed border-outline-variant bg-surface-low px-3 py-2.5 text-xs font-semibold text-on-surface transition-colors duration-150 hover:border-outline hover:bg-surface-high cursor-pointer"
                  >
                    <ImagePlus className="h-4 w-4 shrink-0" />
                    <span className="truncate">
                      {photo ? photo.name : t("wallpaper.pickPhoto")}
                    </span>
                  </label>
                  {photo && (
                    <button
                      type="button"
                      onClick={handleClearPhoto}
                      title={t("wallpaper.clearPhoto")}
                      aria-label={t("wallpaper.clearPhoto")}
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded border border-outline-variant bg-surface-low text-on-surface-variant hover:bg-surface-high hover:text-on-surface cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {photoError && (
                  <p className="rounded border border-error/40 bg-error-container px-2.5 py-1.5 text-xs text-on-error-container">
                    {photoError}
                  </p>
                )}

                <p className="text-[11px] text-on-surface-variant">
                  {t("wallpaper.photoPrivacy")}
                </p>

                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between text-xs">
                    <label
                      htmlFor="slider-blur"
                      className="font-medium text-on-surface"
                    >
                      {t("wallpaper.photoBlur")}
                    </label>
                    <span className="tabular-metric font-semibold text-on-surface">
                      {photoBlurPx}px
                    </span>
                  </div>
                  <input
                    id="slider-blur"
                    type="range"
                    min={0}
                    max={16}
                    step={1}
                    value={photoBlurPx}
                    onChange={(e) => setPhotoBlurPx(Number(e.target.value))}
                    className="w-full accent-primary cursor-pointer"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <label
                      htmlFor="slider-scrim"
                      className="font-medium text-on-surface"
                    >
                      {t("wallpaper.photoScrim")}
                    </label>
                    <span className="tabular-metric font-semibold text-on-surface">
                      {photoScrimPct}%
                    </span>
                  </div>
                  <input
                    id="slider-scrim"
                    type="range"
                    min={0}
                    max={85}
                    step={1}
                    value={photoScrimPct}
                    onChange={(e) => setPhotoScrimPct(Number(e.target.value))}
                    className="w-full accent-primary cursor-pointer"
                  />
                </div>
              </section>
            )}

            {/* Section 3: Display & Safe Zones */}
            <section className="space-y-1 border-t border-outline-variant pt-5">
              <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-outline">
                {t("wallpaper.sectionDisplay")}
              </h2>

              <ToggleRow
                id="toggle-safe-zone"
                label={t("wallpaper.showSafeZone")}
                description={t("wallpaper.showSafeZoneDesc")}
                checked={showSafeZone}
                onChange={setShowSafeZone}
              />

              {/* Per-region Safe Zone Reservation Toggles */}
              <div className="my-2 rounded border border-outline-variant bg-surface-container/60 px-3 py-1.5">
                <p className="pt-1 text-[11px] font-semibold uppercase tracking-wider text-outline">
                  {t("wallpaper.reserveHeader")}
                </p>

                {preset.layoutKind === "desktop_4x3" && (
                  <>
                    <ToggleRow
                      id="toggle-reserve-icons"
                      label={t("wallpaper.reserveDesktopIcons", {
                        pct: Math.round(preset.safeZone.leftPct * 100),
                      })}
                      description={t("wallpaper.reserveDesktopIconsDesc")}
                      checked={safeZoneReservations.reserveDesktopIcons}
                      onChange={(checked) =>
                        setSafeZoneReservations((prev) => ({
                          ...prev,
                          reserveDesktopIcons: checked,
                        }))
                      }
                    />
                    <ToggleRow
                      id="toggle-reserve-bottom"
                      label={t("wallpaper.reserveTaskbar", {
                        pct: Math.round(preset.safeZone.bottomPct * 100),
                      })}
                      description={t("wallpaper.reserveTaskbarDesc")}
                      checked={safeZoneReservations.reserveBottomBar}
                      onChange={(checked) =>
                        setSafeZoneReservations((prev) => ({
                          ...prev,
                          reserveBottomBar: checked,
                        }))
                      }
                    />
                  </>
                )}

                {(preset.layoutKind === "mobile_2x6" ||
                  preset.layoutKind === "fold_cover") && (
                  <>
                    <ToggleRow
                      id="toggle-reserve-clock"
                      label={t("wallpaper.reserveClock", {
                        pct: Math.round(preset.safeZone.topPct * 100),
                      })}
                      description={t("wallpaper.reserveClockDesc")}
                      checked={safeZoneReservations.reserveTopClock}
                      onChange={(checked) =>
                        setSafeZoneReservations((prev) => ({
                          ...prev,
                          reserveTopClock: checked,
                        }))
                      }
                    />
                    <ToggleRow
                      id="toggle-reserve-bottom"
                      label={t("wallpaper.reserveDock", {
                        pct: Math.round(preset.safeZone.bottomPct * 100),
                      })}
                      description={t("wallpaper.reserveDockDesc")}
                      checked={safeZoneReservations.reserveBottomBar}
                      onChange={(checked) =>
                        setSafeZoneReservations((prev) => ({
                          ...prev,
                          reserveBottomBar: checked,
                        }))
                      }
                    />
                  </>
                )}

                {preset.layoutKind === "fold_inner_split" && (
                  <>
                    <ToggleRow
                      id="toggle-reserve-hinge"
                      label={t("wallpaper.reserveHinge", {
                        pct: Math.round(
                          (preset.safeZone.centerGutterPct ?? 0.05) * 100
                        ),
                      })}
                      description={t("wallpaper.reserveHingeDesc")}
                      checked={safeZoneReservations.reserveFoldHinge}
                      onChange={(checked) =>
                        setSafeZoneReservations((prev) => ({
                          ...prev,
                          reserveFoldHinge: checked,
                        }))
                      }
                    />
                    <ToggleRow
                      id="toggle-reserve-bottom"
                      label={t("wallpaper.reserveFoldBar", {
                        pct: Math.round(preset.safeZone.bottomPct * 100),
                      })}
                      description={t("wallpaper.reserveFoldBarDesc")}
                      checked={safeZoneReservations.reserveBottomBar}
                      onChange={(checked) =>
                        setSafeZoneReservations((prev) => ({
                          ...prev,
                          reserveBottomBar: checked,
                        }))
                      }
                    />
                  </>
                )}
              </div>

              <ToggleRow
                id="toggle-year-progress"
                label={t("wallpaper.showYearProgress")}
                description={t("wallpaper.showYearProgressDesc")}
                checked={showYearProgress}
                onChange={setShowYearProgress}
              />

              <ToggleRow
                id="toggle-rank-badges"
                label={t("wallpaper.showRankBadges")}
                description={t("wallpaper.showRankBadgesDesc")}
                checked={showRankBadges}
                onChange={setShowRankBadges}
              />

              {preset.deviceGroup === "mobile" && (
                <div className="pt-3">
                  <p className="mb-1.5 text-xs font-medium text-on-surface">
                    {t("wallpaper.mobileLayout")}
                  </p>
                  <div className="grid grid-cols-2 gap-1.5 rounded border border-outline-variant bg-surface-low p-1">
                    <button
                      type="button"
                      onClick={() => setMobileLayoutMode("grid_2x6")}
                      className={`rounded-sm px-2 py-1.5 text-xs font-semibold transition-colors duration-150 cursor-pointer ${
                        mobileLayoutMode === "grid_2x6"
                          ? "bg-surface-highest text-on-surface"
                          : "text-on-surface-variant hover:text-on-surface"
                      }`}
                    >
                      {t("wallpaper.mobileGrid")}
                    </button>
                    <button
                      type="button"
                      onClick={() => setMobileLayoutMode("quarter_focus")}
                      className={`rounded-sm px-2 py-1.5 text-xs font-semibold transition-colors duration-150 cursor-pointer ${
                        mobileLayoutMode === "quarter_focus"
                          ? "bg-surface-highest text-on-surface"
                          : "text-on-surface-variant hover:text-on-surface"
                      }`}
                    >
                      {t("wallpaper.mobileQuarter")}
                    </button>
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* Group 4: Export Options matching Stitch */}
          <div className="flex flex-col gap-3 border-t border-outline-variant pt-4">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="select-resolution"
                className="text-xs font-semibold text-on-surface-variant"
              >
                {t("wallpaper.resolutionLabel")}
              </label>
              <select
                id="select-resolution"
                value={preset.id}
                onChange={(e) => {
                  setPresetId(e.target.value as WallpaperPresetId);
                  setExportMessage(null);
                }}
                className="tabular-metric w-full rounded border border-outline-variant bg-surface-lowest px-3 py-1.5 text-xs text-on-surface focus:border-outline focus:outline-none"
              >
                {activeDeviceGroup.presetIds.map((id) => {
                  const p = getPresetById(id);
                  return (
                    <option key={p.id} value={p.id}>
                      {p.resolutionLabel} ({p.label})
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded border border-outline-variant bg-surface-container px-3.5 py-2 text-xs font-semibold text-on-surface transition-colors duration-120 hover:bg-surface-high cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {t("common.reset")}
              </button>
              <button
                type="button"
                onClick={handleExport}
                disabled={exporting}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded bg-primary px-4 py-2 text-xs font-semibold text-on-primary transition-opacity duration-120 hover:opacity-90 disabled:opacity-60 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                {exporting
                  ? t("wallpaper.exportingShort")
                  : t("wallpaper.exportShort")}
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
