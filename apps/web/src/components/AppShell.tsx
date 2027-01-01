"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  CalendarDays,
  CloudCheck,
  Dumbbell,
  Languages,
  LayoutGrid,
  LogOut,
  Moon,
  PiggyBank,
  SlidersHorizontal,
  Sun,
} from "lucide-react";
import type { ReactNode } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useLocale } from "@/contexts/LocaleContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useYear } from "@/contexts/YearContext";
import type { TranslationKey } from "@/i18n";
import { GoogleLoginView } from "./GoogleLoginView";

const NAV_ITEMS: ReadonlyArray<{
  href: string;
  labelKey: TranslationKey;
  icon: typeof LayoutGrid;
}> = [
  { href: "/", labelKey: "nav.home", icon: LayoutGrid },
  { href: "/study", labelKey: "nav.study", icon: BookOpen },
  { href: "/health", labelKey: "nav.health", icon: Dumbbell },
  { href: "/saving", labelKey: "nav.saving", icon: PiggyBank },
  { href: "/settings", labelKey: "nav.settings", icon: SlidersHorizontal },
];

const CATEGORY_LEGEND: ReadonlyArray<{
  labelKey: TranslationKey;
  dotClass: string;
}> = [
  { labelKey: "category.study", dotClass: "bg-cat-study" },
  { labelKey: "category.health", dotClass: "bg-cat-health" },
  { labelKey: "category.saving", dotClass: "bg-cat-saving" },
  { labelKey: "category.other", dotClass: "bg-cat-other" },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user, loading, configured, error, signInWithGoogle, signOut } =
    useAuth();
  const { year, setYear, availableYears } = useYear();
  const { theme, toggleTheme } = useTheme();
  const { locale, toggleLocale, t } = useLocale();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-on-surface-variant text-sm">
        {t("common.loadingApp")}
      </div>
    );
  }

  if (configured && !user) {
    return (
      <GoogleLoginView
        year={year}
        error={error}
        onSignIn={signInWithGoogle}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-background text-on-surface">
      {/* Persistent 240px Sidebar matching Stitch Chronicle Slate */}
      <aside className="hidden lg:flex w-60 shrink-0 min-h-screen flex-col justify-between border-r border-outline-variant bg-surface-low p-6">
        <div className="flex flex-col gap-8">
          {/* Brand Mark */}
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-outline-variant">
            <Link href="/" className="flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-primary" />
              <span className="font-editorial text-lg font-semibold tracking-tight text-on-surface">
                Chronicle
              </span>
            </Link>
            <select
              aria-label={t("nav.selectYear")}
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="tabular-metric rounded-sm bg-surface-high px-2 py-1 text-xs font-medium text-on-surface-variant focus:outline-none cursor-pointer"
            >
              {availableYears.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          {/* Primary Navigation (5 items matching Stitch; /wallpaper highlights Home) */}
          <nav aria-label={t("nav.primaryAria")} className="flex flex-col gap-1">
            {NAV_ITEMS.map(({ href, labelKey, icon: Icon }) => {
              const active =
                href === "/"
                  ? pathname === "/" || pathname.startsWith("/wallpaper")
                  : pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-2.5 rounded px-4 py-2 text-[13px] font-semibold transition-colors duration-120 ${
                    active
                      ? "bg-surface-high text-primary border border-outline-variant"
                      : "border border-transparent text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{t(labelKey)}</span>
                </Link>
              );
            })}
          </nav>

          {/* Category Legend (2-col grid matching Stitch) */}
          <div className="flex flex-col gap-2.5 pt-4 border-t border-outline-variant">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
              {t("nav.goalCategories")}
            </span>
            <div className="grid grid-cols-2 gap-2">
              {CATEGORY_LEGEND.map((item) => (
                <div
                  key={item.labelKey}
                  className="flex items-center gap-1.5 text-xs text-on-surface-variant"
                >
                  <span className={`h-2 w-2 rounded-full ${item.dotClass}`} />
                  <span>{t(item.labelKey)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Sync Status Footer matching Stitch */}
        <div className="flex flex-col gap-3 pt-4 border-t border-outline-variant">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs text-on-surface-variant">
              <CloudCheck className="h-3.5 w-3.5 text-cat-health" />
              <span>
                {configured ? t("common.androidSync") : t("common.localPreview")}
              </span>
            </div>
            <span className="tabular-metric text-xs text-on-surface-variant">
              v2.6
            </span>
          </div>
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={toggleTheme}
                className="flex items-center gap-1.5 rounded border border-outline-variant px-2 py-1 text-xs text-on-surface-variant hover:bg-surface-container hover:text-on-surface cursor-pointer"
              >
                {theme === "dark" ? (
                  <>
                    <Sun className="h-3.5 w-3.5" /> {t("nav.themeLight")}
                  </>
                ) : (
                  <>
                    <Moon className="h-3.5 w-3.5" /> {t("nav.themeDark")}
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={toggleLocale}
                aria-label={t("nav.toggleLanguage")}
                title={t("nav.toggleLanguage")}
                className="tabular-metric flex items-center gap-1 rounded border border-outline-variant px-2 py-1 text-xs font-semibold text-on-surface-variant hover:bg-surface-container hover:text-on-surface cursor-pointer"
              >
                <Languages className="h-3.5 w-3.5" />
                {locale.toUpperCase()}
              </button>
            </div>
            {user && (
              <button
                type="button"
                onClick={signOut}
                title={t("nav.signOut")}
                className="flex items-center gap-1 rounded px-2 py-1 text-xs text-on-surface-variant hover:bg-surface-container hover:text-on-surface cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                {t("nav.signOutShort")}
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile/Tablet Topbar */}
        <header className="flex lg:hidden items-center justify-between border-b border-outline-variant bg-surface-low px-4 py-3">
          <Link href="/" className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-primary" />
            <span className="font-editorial text-lg font-semibold">
              Chronicle
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <select
              aria-label={t("nav.selectYear")}
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="tabular-metric rounded-sm bg-surface-high px-2 py-1 text-xs"
            >
              {availableYears.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={toggleLocale}
              aria-label={t("nav.toggleLanguage")}
              className="tabular-metric inline-flex items-center gap-1 rounded border border-outline-variant px-2 py-1 text-xs font-semibold text-on-surface-variant"
            >
              <Languages className="h-3.5 w-3.5" />
              {locale.toUpperCase()}
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={t("nav.toggleTheme")}
              className="rounded border border-outline-variant p-1.5 text-on-surface-variant"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
          </div>
        </header>

        {/* Mobile Nav Strip */}
        <nav
          aria-label={t("nav.mobileAria")}
          className="flex lg:hidden items-center gap-1 overflow-x-auto border-b border-outline-variant bg-surface-low px-4 py-2"
        >
          {NAV_ITEMS.map(({ href, labelKey, icon: Icon }) => {
            const active =
              href === "/"
                ? pathname === "/" || pathname.startsWith("/wallpaper")
                : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold ${
                  active
                    ? "bg-surface-high text-primary border border-outline-variant"
                    : "text-on-surface-variant"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t(labelKey)}
              </Link>
            );
          })}
        </nav>

        <main className="mx-auto w-full max-w-7xl flex-1 p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
