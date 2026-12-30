import { describe, expect, it } from "vitest";
import {
  createEmptyWeekLog,
  formatWeekDateRange,
  getNextIsoWeekKey,
  validateWeeklyHealthLog,
} from "./useHealthData";

describe("health helpers", () => {
  it("advances ISO weeks across 52-week and 53-week year boundaries", () => {
    expect(getNextIsoWeekKey("2026-W52")).toBe("2026-W53");
    expect(getNextIsoWeekKey("2026-W53")).toBe("2027-W01");
    expect(getNextIsoWeekKey("2025-W52")).toBe("2026-W01");
  });

  it("formats dd/mm–dd/mm date range for ISO weeks", () => {
    expect(formatWeekDateRange("2026-W23")).toBe("01/06–07/06");
    expect(formatWeekDateRange("2026-W53")).toBe("28/12–03/01");
  });

  it("validates WeeklyHealthLog strictly against firestore.rules bounds", () => {
    const valid = createEmptyWeekLog("2026-W53");
    expect(validateWeeklyHealthLog(valid)).toBeNull();
    expect(
      validateWeeklyHealthLog({
        ...valid,
        gymCount: 5,
        eatingOutCount: 2,
        weightKg: 66.4,
      })
    ).toBeNull();

    expect(
      validateWeeklyHealthLog({ ...valid, gymCount: 51 })
    ).not.toBeNull();
    expect(
      validateWeeklyHealthLog({ ...valid, eatingOutCount: 101 })
    ).not.toBeNull();
    expect(
      validateWeeklyHealthLog({ ...valid, weightKg: 0 })
    ).not.toBeNull();
    expect(
      validateWeeklyHealthLog({ ...valid, weightKg: 501 })
    ).not.toBeNull();
  });
});
