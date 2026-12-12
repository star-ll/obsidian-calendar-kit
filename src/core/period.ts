import type { PeriodType } from "../types";

const DAY_MS = 86_400_000;

export interface DateRange {
  start: Date;
  end: Date;
}

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function addDays(date: Date, days: number): Date {
  const result = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  result.setDate(result.getDate() + days);
  return result;
}

export function startOfWeek(date: Date, weekStart: number): Date {
  const day = startOfDay(date);
  const offset = (day.getDay() - weekStart + 7) % 7;
  return addDays(day, -offset);
}

export function endOfWeek(date: Date, weekStart: number): Date {
  return addDays(startOfWeek(date, weekStart), 6);
}

export function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function endOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0);
}

export function startOfQuarter(date: Date): Date {
  const quarter = Math.floor(date.getMonth() / 3);
  return new Date(date.getFullYear(), quarter * 3, 1);
}

export function endOfQuarter(date: Date): Date {
  const quarter = Math.floor(date.getMonth() / 3);
  return new Date(date.getFullYear(), quarter * 3 + 3, 0);
}

export function startOfYear(date: Date): Date {
  return new Date(date.getFullYear(), 0, 1);
}

export function endOfYear(date: Date): Date {
  return new Date(date.getFullYear(), 11, 31);
}

export function quarterOf(date: Date): number {
  return Math.floor(date.getMonth() / 3) + 1;
}

export function periodRange(type: PeriodType, date: Date, weekStart: number): DateRange {
  switch (type) {
    case "day":
      return { start: startOfDay(date), end: startOfDay(date) };
    case "week":
      return { start: startOfWeek(date, weekStart), end: endOfWeek(date, weekStart) };
    case "month":
      return { start: startOfMonth(date), end: endOfMonth(date) };
    case "quarter":
      return { start: startOfQuarter(date), end: endOfQuarter(date) };
    case "year":
      return { start: startOfYear(date), end: endOfYear(date) };
  }
}

/** Shifts a date by whole periods. Returns the start of the resulting period. */
export function addPeriods(type: PeriodType, date: Date, amount: number, weekStart: number): Date {
  switch (type) {
    case "day":
      return addDays(date, amount);
    case "week":
      return addDays(startOfWeek(date, weekStart), amount * 7);
    case "month":
      return new Date(date.getFullYear(), date.getMonth() + amount, 1);
    case "quarter":
      return new Date(date.getFullYear(), date.getMonth() + amount * 3, 1);
    case "year":
      return new Date(date.getFullYear() + amount, 0, 1);
  }
}

export function isoWeekParts(date: Date): { year: number; week: number } {
  const target = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = (target.getUTCDay() + 6) % 7;
  target.setUTCDate(target.getUTCDate() - day + 3);
  const isoYear = target.getUTCFullYear();
  const jan4 = new Date(Date.UTC(isoYear, 0, 4));
  const jan4Day = (jan4.getUTCDay() + 6) % 7;
  const week1Monday = new Date(Date.UTC(isoYear, 0, 4 - jan4Day));
  const week = Math.round((target.getTime() - week1Monday.getTime()) / (7 * DAY_MS)) + 1;
  return { year: isoYear, week };
}

/**
 * Week-of-year and week-year using the locale's convention:
 * - Monday start follows ISO (week 1 contains Jan 4).
 * - Sunday start follows the US convention (week 1 contains Jan 1).
 */
export function localeWeekParts(date: Date, weekStart: number): { year: number; week: number } {
  const start = startOfWeek(date, weekStart);
  const anchorDay = weekStart === 1 ? 4 : 1;
  const firstWeekStart = (year: number) => startOfWeek(new Date(year, 0, anchorDay), weekStart);

  let year = start.getFullYear();
  let week1 = firstWeekStart(year);
  if (start.getTime() < week1.getTime()) {
    year -= 1;
    week1 = firstWeekStart(year);
  } else {
    const next = firstWeekStart(year + 1);
    if (start.getTime() >= next.getTime()) {
      year += 1;
      week1 = next;
    }
  }

  return { year, week: Math.round((start.getTime() - week1.getTime()) / (7 * DAY_MS)) + 1 };
}

export function localeWeekNumber(date: Date, weekStart: number): number {
  return localeWeekParts(date, weekStart).week;
}

export function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export function dateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}
