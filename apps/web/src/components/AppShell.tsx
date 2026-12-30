"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  CalendarRange,
  HeartPulse,
  Image as ImageIcon,
  LogIn,
  LogOut,
  Moon,
  PiggyBank,
  Settings,
  Sun,
} from "lucide-react";
import type { ReactNode } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useYear } from "@/contexts/YearContext";

const NAV_ITEMS = [
  { href: "/", label: "Home", icon: CalendarRange },
  { href: "/study", label: "Học tập", icon: BookOpen },
  { href: "/health", label: "Sức khỏe", icon: HeartPulse },
  { href: "/saving", label: "Tiết kiệm", icon: PiggyBank },
  { href: "/wallpaper", label: "Wallpaper", icon: ImageIcon },
  { href: "/settings", label: "Cài đặt", icon: Settings },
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
              Yearly Goal & Habit Planner
            </h1>
            <p className="mt-2 text-sm text-on-surface-variant">
              Đăng nhập bằng Google để đồng bộ kế hoạch 12 tháng, Kanban học
              tập, sức khỏe và tiết kiệm giữa Web & Android.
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
    <div className="min-h-screen flex bg-background text-on-surface">
      {/* Persistent 240px Sidebar (Chronicle Slate) */}
      <aside className="hidden md:flex w-60 shrink-0 flex-col justify-between border-r border-outline-variant bg-surface-low px-4 py-5">
        <div>
          <div className="flex items-center justify-between px-2">
            <span className="font-editorial text-xl font-semibold tracking-tight text-on-surface">
              Chronicle
            </span>
            <select
              aria-label="Chọn năm"
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="tabular-metric rounded border border-outline-variant bg-surface-container px-2 py-0.5 text-xs font-medium text-on-surface focus:outline-none focus:border-outline"
            >
              {availableYears.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <nav className="mt-6 space-y-1">
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              const active =
                href === "/" ? pathname === "/" : pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={`flex items-center gap-2.5 rounded px-2.5 py-2 text-sm font-medium transition-colors duration-150 ${
                    active
                      ? "bg-surface-high text-on-surface"
                      : "text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="mt-8 border-t border-outline-variant pt-5 px-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-outline">
              Phân loại mục tiêu
            </p>
            <ul className="mt-3 space-y-2">
              {CATEGORY_LEGEND.map((item) => (
                <li
                  key={item.label}
                  className="flex items-center gap-2 text-xs text-on-surface-variant"
                >
                  <span className={`h-2 w-2 rounded-full ${item.dotClass}`} />
                  <span>{item.label}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="space-y-3 border-t border-outline-variant pt-4 px-2">
          {!configured && (
            <p className="rounded border border-outline-variant bg-surface-container px-2.5 py-1.5 text-[11px] text-on-surface-variant">
              Chế độ Preview (chưa cấu hình Firebase env)
            </p>
          )}
          <div className="flex items-center justify-between">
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

      {/* Main Fluid Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Topbar */}
        <header className="flex md:hidden items-center justify-between border-b border-outline-variant bg-surface-low px-4 py-3">
          <span className="font-editorial text-lg font-semibold">Chronicle</span>
          <div className="flex items-center gap-2">
            <select
              aria-label="Chọn năm"
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="tabular-metric rounded border border-outline-variant bg-surface-container px-2 py-1 text-xs"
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

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
