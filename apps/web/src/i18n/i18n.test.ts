import { describe, expect, it } from "vitest";
import { en } from "./en";
import {
  formatMonthName,
  formatMonthShort,
  getWeekdayShortLabels,
  translate,
} from "./index";
import { vi } from "./vi";

describe("i18n dictionaries & helpers", () => {
  it("keeps 100% key parity between en and vi dictionaries", () => {
    const enKeys = Object.keys(en).sort();
    const viKeys = Object.keys(vi).sort();
    expect(viKeys).toEqual(enKeys);
  });

  it("has non-empty translations for all keys in both locales", () => {
    for (const key of Object.keys(en) as Array<keyof typeof en>) {
      expect(en[key].trim().length, `en[${key}]`).toBeGreaterThan(0);
      expect(vi[key].trim().length, `vi[${key}]`).toBeGreaterThan(0);
    }
  });

  it("interpolates placeholders in translate()", () => {
    expect(translate("en", "home.title", { year: 2026 })).toBe("2026 Yearly Plan");
    expect(translate("vi", "home.title", { year: 2026 })).toBe("Kế hoạch Năm 2026");
  });

  it("formats months and weekdays by locale", () => {
    expect(formatMonthName("en", 1)).toBe("January");
    expect(formatMonthName("vi", 1)).toBe("Tháng 1");
    expect(formatMonthShort("en", 1)).toBe("Jan");
    expect(formatMonthShort("vi", 1)).toBe("T1");
    expect(getWeekdayShortLabels("en")).toEqual([
      "Mon",
      "Tue",
      "Wed",
      "Thu",
      "Fri",
      "Sat",
      "Sun",
    ]);
    expect(getWeekdayShortLabels("vi")).toEqual([
      "T2",
      "T3",
      "T4",
      "T5",
      "T6",
      "T7",
      "CN",
    ]);
  });
});
