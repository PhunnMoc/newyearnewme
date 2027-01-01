"use client";

import { useState, type FormEvent } from "react";
import {
  AlertCircle,
  CalendarDays,
  CloudSync,
  Lock,
  Mail,
  Moon,
  ShieldCheck,
  Smartphone,
  Sun,
} from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";

interface GoogleLoginViewProps {
  year: number;
  error: string | null;
  onClearError?: () => void;
  onSignIn: () => Promise<void> | void;
  onSignInWithEmail: (email: string, password: string) => Promise<void>;
  onSignUpWithEmail: (email: string, password: string) => Promise<void>;
}

export function GoogleLoginView({
  year,
  error,
  onClearError,
  onSignIn,
  onSignInWithEmail,
  onSignUpWithEmail,
}: GoogleLoginViewProps) {
  const { theme, toggleTheme } = useTheme();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleModeSwitch = (nextMode: "signin" | "signup") => {
    setMode(nextMode);
    onClearError?.();
  };

  const handleEmailSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setSubmitting(true);
    try {
      if (mode === "signin") {
        await onSignInWithEmail(email, password);
      } else {
        await onSignUpWithEmail(email, password);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-background text-on-surface p-6 lg:p-8">
      {/* Top Bar: Brand + Theme Toggle */}
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <CalendarDays className="h-6 w-6 text-primary" aria-hidden="true" />
          <span className="font-editorial text-lg font-semibold tracking-tight text-on-surface">
            Chronicle
          </span>
        </div>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Chuyển giao diện Sáng/Tối"
          className="inline-flex min-h-10 items-center gap-2 rounded border border-outline-variant bg-surface-low px-3 py-1.5 text-xs font-semibold text-on-surface transition-colors duration-150 hover:bg-surface-container cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          {theme === "dark" ? (
            <>
              <Sun className="h-4 w-4" aria-hidden="true" />
              <span>Nền sáng</span>
            </>
          ) : (
            <>
              <Moon className="h-4 w-4" aria-hidden="true" />
              <span>Nền tối</span>
            </>
          )}
        </button>
      </header>

      {/* Centered Auth Card */}
      <main className="flex flex-1 items-center justify-center py-8">
        <section
          aria-label="Đăng nhập Chronicle"
          className="flex w-full max-w-md flex-col gap-5 rounded-lg border border-outline-variant bg-surface-low p-8"
        >
          <div className="flex flex-col gap-2.5 text-center">
            <div className="mx-auto inline-flex items-center gap-1.5 rounded-full bg-[var(--pastel-blue-bg)] px-3 py-1 text-[var(--pastel-blue-fg)]">
              <CloudSync className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="tabular-metric text-xs font-medium">
                Đồng bộ Web &amp; Android
              </span>
            </div>

            <h1 className="font-editorial text-balance text-3xl font-semibold tracking-tight text-on-surface">
              {mode === "signin" ? "Đăng nhập Chronicle" : "Tạo tài khoản Chronicle"}
            </h1>

            <p className="text-pretty text-sm leading-relaxed text-on-surface-variant">
              Đồng bộ kế hoạch 12 tháng, bảng Kanban học tập và quỹ tiết kiệm
              giữa Web và Android qua Firebase.
            </p>
          </div>

          {/* Mode Tabs: Sign In / Sign Up */}
          <div
            role="tablist"
            aria-label="Phương thức tài khoản"
            className="grid grid-cols-2 rounded border border-outline-variant bg-surface-lowest p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signin"}
              onClick={() => handleModeSwitch("signin")}
              className={`rounded py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                mode === "signin"
                  ? "bg-surface-high text-on-surface"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              Đăng nhập
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signup"}
              onClick={() => handleModeSwitch("signup")}
              className={`rounded py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                mode === "signup"
                  ? "bg-surface-high text-on-surface"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              Đăng ký mới
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded border border-error/40 bg-error-container px-3 py-2.5 text-xs text-on-error-container"
            >
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {/* Email / Password Form */}
          <form onSubmit={handleEmailSubmit} className="flex flex-col gap-3">
            <label className="flex flex-col gap-1.5 text-xs font-medium text-on-surface-variant">
              <span>Email</span>
              <div className="relative flex items-center">
                <Mail
                  className="pointer-events-none absolute left-3 h-4 w-4 text-on-surface-variant"
                  aria-hidden="true"
                />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded border border-outline-variant bg-surface-lowest py-2.5 pl-9 pr-3 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary focus:outline-none"
                />
              </div>
            </label>

            <label className="flex flex-col gap-1.5 text-xs font-medium text-on-surface-variant">
              <span>Mật khẩu</span>
              <div className="relative flex items-center">
                <Lock
                  className="pointer-events-none absolute left-3 h-4 w-4 text-on-surface-variant"
                  aria-hidden="true"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  autoComplete={
                    mode === "signin" ? "current-password" : "new-password"
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Tối thiểu 6 ký tự"
                  className="w-full rounded border border-outline-variant bg-surface-lowest py-2.5 pl-9 pr-3 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary focus:outline-none"
                />
              </div>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="mt-1 flex min-h-11 w-full items-center justify-center rounded bg-primary px-4 py-2.5 text-sm font-semibold text-on-primary transition-opacity hover:opacity-90 disabled:opacity-60 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {submitting
                ? "Đang xử lý..."
                : mode === "signin"
                  ? "Đăng nhập bằng Email"
                  : "Tạo tài khoản bằng Email"}
            </button>
          </form>

          {/* Divider */}
          <div className="flex items-center gap-3 text-[11px] uppercase tracking-wider text-on-surface-variant">
            <span className="h-px flex-1 bg-outline-variant" />
            <span>hoặc</span>
            <span className="h-px flex-1 bg-outline-variant" />
          </div>

          {/* Google Sign-In CTA */}
          <div className="flex flex-col gap-2">
            <button
              type="button"
              disabled={submitting}
              onClick={onSignIn}
              className="flex min-h-11 w-full items-center justify-center gap-2.5 rounded border border-outline-variant bg-surface-lowest px-4 py-2.5 text-sm font-semibold text-on-surface transition-colors duration-150 hover:bg-surface-container disabled:opacity-60 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 18 18"
                aria-hidden="true"
                className="shrink-0"
              >
                <path
                  fill="#4285F4"
                  d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.615z"
                />
                <path
                  fill="#34A853"
                  d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z"
                />
                <path
                  fill="#FBBC05"
                  d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z"
                />
                <path
                  fill="#EA4335"
                  d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z"
                />
              </svg>
              <span>Tiếp tục với Google</span>
            </button>
          </div>

          {/* Sync Highlights */}
          <div className="flex flex-col gap-2 border-t border-outline-variant pt-4">
            <div className="flex items-center gap-2 text-xs text-on-surface-variant">
              <ShieldCheck
                className="h-4 w-4 shrink-0 text-cat-health"
                aria-hidden="true"
              />
              <span>Chỉ yêu cầu quyền đọc tên &amp; email cơ bản</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-on-surface-variant">
              <Smartphone
                className="h-4 w-4 shrink-0 text-cat-study"
                aria-hidden="true"
              />
              <span>Tự động nhận diện dữ liệu từ Android newyearnewme</span>
            </div>
          </div>
        </section>
      </main>

      {/* Minimal Footer */}
      <footer className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-2 border-t border-outline-variant pt-4">
        <span className="tabular-metric text-xs text-on-surface-variant">
          Chronicle · Yearly Planner · {year}
        </span>
        <span className="text-xs font-medium text-on-surface-variant">
          newyearnewme · Firebase Realtime Sync
        </span>
      </footer>
    </div>
  );
}
