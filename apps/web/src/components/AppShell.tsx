"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  CalendarDays,
  CloudCheck,
  Dumbbell,
  LayoutGrid,
  LogIn,
  LogOut,
  Moon,
  PiggyBank,
  SlidersHorizontal,
  Sun,
} from "lucide-react";
import type { ReactNode } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useYear } from "@/contexts/YearContext";

const NAV_ITEMS = [
  { href: "/", label: "Home", icon: LayoutGrid },
  { href: "/study", label: "Học tập", icon: BookOpen },
  { href: "/health", label: "Sức khỏe", icon: Dumbbell },
  { href: "/saving", label: "Tiết kiệm", icon: PiggyBank },
  { href: "/settings", label: "Cài đặt", icon: SlidersHorizontal },
] as const;

const CATEGORY_LEGEND = [
  { label: "Học tập", dotClass: "bg-cat-study" },
  { label: "Sức khỏe", dotClass: "bg-cat-health" },
  { label: "Tiết kiệm", dotClass: "bg-cat-saving" },
  { label: "Khác", dotClass: "bg-cat-other" },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user, loading, configured, error, signInWithGoogle, signOut } =
    useAuth();
  const { year, setYear, availableYears } = useYear();
  const { theme, toggleTheme } = useTheme();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-on-surface-variant text-sm">
        Đang tải Chronicle...
      </div>
    );
  }

  if (configured && !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background px-6">
        <div className="w-full max-w-md rounded-md border border-outline-variant bg-surface-container p-8">
          <div className="mb-6">
            <p className="tabular-metric text-xs uppercase tracking-widest text-on-surface-variant">
              Chronicle · {year}
            </p>
            <h1 className="font-editorial mt-2 text-3xl font-semibold text-on-surface">
              Yearly Goal &amp; Habit Planner
            </h1>
            <p className="mt-2 text-sm text-on-surface-variant">
              Đăng nhập bằng Google để đồng bộ kế hoạch 12 tháng, Kanban học
              tập, sức khỏe và tiết kiệm giữa Web &amp; Android.
            </p>
          </div>
          {error && (
            <div className="mb-4 rounded border border-error/40 bg-error-container px-3 py-2 text-xs text-on-error-container">
              {error}
            </div>
          )}
          <button
            type="button"
            onClick={signInWithGoogle}
            className="flex w-full items-center justify-center gap-2 rounded bg-primary px-4 py-2.5 text-sm font-semibold text-on-primary transition-opacity duration-150 hover:opacity-90 cursor-pointer"
          >
            <LogIn className="h-4 w-4" />
            Đăng nhập bằng Google
          </button>
        </div>
      </div>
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
              aria-label="Chọn năm"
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
          <nav aria-label="Điều hướng chính" className="flex flex-col gap-1">
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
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
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Category Legend (2-col grid matching Stitch) */}
          <div className="flex flex-col gap-2.5 pt-4 border-t border-outline-variant">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
              Phân loại mục tiêu
            </span>
            <div className="grid grid-cols-2 gap-2">
              {CATEGORY_LEGEND.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center gap-1.5 text-xs text-on-surface-variant"
                >
                  <span className={`h-2 w-2 rounded-full ${item.dotClass}`} />
                  <span>{item.label}</span>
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
              <span>{configured ? "Đồng bộ Android" : "Local Preview"}</span>
            </div>
            <span className="tabular-metric text-xs text-on-surface-variant">
              v2.6
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="flex items-center gap-1.5 rounded border border-outline-variant px-2.5 py-1 text-xs text-on-surface-variant hover:bg-surface-container hover:text-on-surface cursor-pointer"
            >
              {theme === "dark" ? (
                <>
                  <Sun className="h-3.5 w-3.5" /> Sáng
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5" /> Tối
                </>
              )}
            </button>
            {user && (
              <button
                type="button"
                onClick={signOut}
                title="Đăng xuất"
                className="flex items-center gap-1 rounded px-2 py-1 text-xs text-on-surface-variant hover:bg-surface-container hover:text-on-surface cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                Thoát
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
              aria-label="Chọn năm"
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
              onClick={toggleTheme}
              aria-label="Đổi giao diện"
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
          aria-label="Điều hướng di động"
          className="flex lg:hidden items-center gap-1 overflow-x-auto border-b border-outline-variant bg-surface-low px-4 py-2"
        >
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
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
                {label}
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
