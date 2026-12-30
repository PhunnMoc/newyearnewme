import type { Metadata } from "next";
import { Playfair_Display, Raleway, Red_Hat_Mono } from "next/font/google";
import type { ReactNode } from "react";
import { AppShell } from "@/components/AppShell";
import { AuthProvider } from "@/contexts/AuthContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { YearProvider } from "@/contexts/YearContext";
import "./globals.css";

const playfair = Playfair_Display({
  subsets: ["latin", "vietnamese"],
  weight: ["500", "600", "700"],
  variable: "--font-playfair",
});

const raleway = Raleway({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-raleway",
});

const redHatMono = Red_Hat_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-red-hat-mono",
});

export const metadata: Metadata = {
  title: "Chronicle — Yearly Goal & Habit Planner",
  description:
    "Quản lý kế hoạch 12 tháng, Kanban học tập, thói quen sức khỏe, xếp hạng tiết kiệm và Wallpaper Studio.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="vi"
      className={`dark ${playfair.variable} ${raleway.variable} ${redHatMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full">
        <ThemeProvider>
          <AuthProvider>
            <YearProvider>
              <AppShell>{children}</AppShell>
            </YearProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
