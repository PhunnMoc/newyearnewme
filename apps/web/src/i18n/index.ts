import { en, type Dictionary, type TranslationKey } from "./en";
import { vi } from "./vi";

export type Locale = "en" | "vi";
export type { Dictionary, TranslationKey };

export const dictionaries: Record<Locale, Dictionary> = {
  en,
  vi,
};

export function translate(
  locale: Locale,
  key: TranslationKey,
  vars?: Record<string, string | number>
): string {
  const template = dictionaries[locale][key] ?? en[key];
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (_, name: string) =>
    vars[name] !== undefined ? String(vars[name]) : `{${name}}`
  );
}

export function getIntlLocale(locale: Locale): string {
  return locale === "vi" ? "vi-VN" : "en-US";
}

const EN_MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

const EN_MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export function formatMonthName(
  locale: Locale,
  month: number,
  paddedVi = false
): string {
  const idx = Math.min(12, Math.max(1, Math.floor(month))) - 1;
  if (locale === "en") return EN_MONTHS[idx];
  const mStr = paddedVi ? String(idx + 1).padStart(2, "0") : String(idx + 1);
  return `Tháng ${mStr}`;
}

export function formatMonthShort(locale: Locale, month: number): string {
  const idx = Math.min(12, Math.max(1, Math.floor(month))) - 1;
  if (locale === "en") return EN_MONTHS_SHORT[idx];
  return `T${idx + 1}`;
}

export function getWeekdayShortLabels(locale: Locale): readonly string[] {
  if (locale === "en") {
    return ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  }
  return ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
}

export function formatDateShort(locale: Locale, date: Date): string {
  return new Intl.DateTimeFormat(getIntlLocale(locale), {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}
