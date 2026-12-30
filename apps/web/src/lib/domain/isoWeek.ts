export interface IsoWeekInfo {
  isoYear: number;
  isoWeek: number; // 1..53
  weekKey: string; // "YYYY-Www"
}

/**
 * Returns ISO 8601 week-year and week number (Monday = start of week)
 * using UTC calendar dates derived from the given local/UTC Date.
 */
export function getIsoWeekInfo(date: Date): IsoWeekInfo {
  const utc = new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
  );
  // ISO weekday: Monday=1 ... Sunday=7
  const dayNum = utc.getUTCDay() || 7;
  // Move to nearest Thursday (ISO week belongs to the year containing Thursday)
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const isoYear = utc.getUTCFullYear();
  const yearStart = new Date(Date.UTC(isoYear, 0, 1));
  const isoWeek = Math.ceil(
    ((utc.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7
  );
  return {
    isoYear,
    isoWeek,
    weekKey: formatIsoWeekKey(isoYear, isoWeek),
  };
}

export function formatIsoWeekKey(isoYear: number, isoWeek: number): string {
  return `${isoYear}-W${String(isoWeek).padStart(2, "0")}`;
}

export function parseIsoWeekKey(
  weekKey: string
): { isoYear: number; isoWeek: number } | null {
  const match = /^(\d{4})-W(\d{2})$/.exec(weekKey);
  if (!match) return null;
  const isoYear = Number(match[1]);
  const isoWeek = Number(match[2]);
  const maxWeeks = getWeeksInIsoYear(isoYear);
  if (isoWeek < 1 || isoWeek > maxWeeks) return null;
  return { isoYear, isoWeek };
}

/** Number of ISO weeks in a given ISO year (52 or 53). */
export function getWeeksInIsoYear(isoYear: number): number {
  // Dec 28 is always in the last ISO week of its year.
  return getIsoWeekInfo(new Date(isoYear, 11, 28)).isoWeek;
}

/** Returns the previous ISO week key, handling W01 -> previous year's W52/W53. */
export function getPreviousIsoWeekKey(weekKey: string): string {
  const parsed = parseIsoWeekKey(weekKey);
  if (!parsed) {
    throw new Error(`Invalid ISO week key: ${weekKey}`);
  }
  if (parsed.isoWeek > 1) {
    return formatIsoWeekKey(parsed.isoYear, parsed.isoWeek - 1);
  }
  const prevYear = parsed.isoYear - 1;
  return formatIsoWeekKey(prevYear, getWeeksInIsoYear(prevYear));
}

/** Returns the 7 local YYYY-MM-DD date strings (Mon..Sun) for an ISO week key. */
export function getIsoWeekDates(weekKey: string): string[] {
  const parsed = parseIsoWeekKey(weekKey);
  if (!parsed) {
    throw new Error(`Invalid ISO week key: ${weekKey}`);
  }
  // Jan 4 is always in ISO week 1.
  const jan4 = new Date(Date.UTC(parsed.isoYear, 0, 4));
  const jan4Day = jan4.getUTCDay() || 7;
  const week1Monday = new Date(jan4);
  week1Monday.setUTCDate(jan4.getUTCDate() - (jan4Day - 1));

  const targetMonday = new Date(week1Monday);
  targetMonday.setUTCDate(week1Monday.getUTCDate() + (parsed.isoWeek - 1) * 7);

  const dates: string[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(targetMonday);
    d.setUTCDate(targetMonday.getUTCDate() + i);
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, "0");
    const day = String(d.getUTCDate()).padStart(2, "0");
    dates.push(`${y}-${m}-${day}`);
  }
  return dates;
}
