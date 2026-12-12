import type { PeriodType } from "../types";
import type { LocalePack } from "./locale";
import { isoWeekParts, localeWeekParts, quarterOf } from "./period";

export const DEFAULT_FORMATS: Record<PeriodType, string> = {
  day: "YYYY-MM-DD",
  week: "gggg-[W]ww",
  month: "YYYY-MM",
  quarter: "YYYY-[Q]Q",
  year: "YYYY",
};

const pad = (value: number, length = 2): string => String(value).padStart(length, "0");

type Token = [pattern: string, render: () => string];

/**
 * A small, dependency-free date formatter for file names.
 * Supported tokens: YYYY YY MMMM MMM MM M DD D dddd ddd d Q ww w WW W GGGG gggg HH H mm m ss s A a
 * Wrap literal text in square brackets, e.g. `GGGG-[W]ww`.
 */
export function formatDate(date: Date, pattern: string, locale: LocalePack, weekStart: number): string {
  let output = "";
  for (let index = 0; index < pattern.length; index += 1) {
    const char = pattern[index];

    if (char === "[") {
      const end = pattern.indexOf("]", index);
      if (end > -1) {
        output += pattern.slice(index + 1, end);
        index = end;
        continue;
      }
    }

    const rest = pattern.slice(index);
    const tokens: Token[] = [
      ["YYYY", () => String(date.getFullYear())],
      ["GGGG", () => String(isoWeekParts(date).year)],
      ["gggg", () => String(localeWeekParts(date, weekStart).year)],
      ["MMMM", () => locale.monthNames[date.getMonth()]],
      ["MMM", () => locale.monthNamesShort[date.getMonth()]],
      ["dddd", () => locale.weekdayNames[date.getDay()]],
      ["ddd", () => locale.weekdayNamesShort[date.getDay()]],
      ["YY", () => pad(date.getFullYear() % 100)],
      ["MM", () => pad(date.getMonth() + 1)],
      ["DD", () => pad(date.getDate())],
      ["ww", () => pad(localeWeekParts(date, weekStart).week)],
      ["WW", () => pad(isoWeekParts(date).week)],
      ["HH", () => pad(date.getHours())],
      ["H", () => String(date.getHours())],
      ["mm", () => pad(date.getMinutes())],
      ["m", () => String(date.getMinutes())],
      ["ss", () => pad(date.getSeconds())],
      ["s", () => String(date.getSeconds())],
      ["A", () => (date.getHours() < 12 ? "AM" : "PM")],
      ["a", () => (date.getHours() < 12 ? "am" : "pm")],
      ["M", () => String(date.getMonth() + 1)],
      ["D", () => String(date.getDate())],
      ["Q", () => String(quarterOf(date))],
      ["w", () => String(localeWeekParts(date, weekStart).week)],
      ["W", () => String(isoWeekParts(date).week)],
      ["d", () => String(date.getDay())],
    ];

    const matched = tokens.find(([token]) => rest.startsWith(token));
    if (matched) {
      output += matched[1]();
      index += matched[0].length - 1;
    } else {
      output += char;
    }
  }
  return output;
}

/** Formats a path pattern, allowing `/` to create nested folders. */
export function formatPath(date: Date, pattern: string, locale: LocalePack, weekStart: number): string {
  const formatted = formatDate(date, pattern, locale, weekStart);
  return formatted
    .split("/")
    .map((segment) => sanitizeFilename(segment))
    .filter((segment) => segment.length > 0)
    .join("/");
}

export function sanitizeFilename(name: string): string {
  return name.replace(/[\\/:*?"<>|#^]/g, "-").replace(/\s+/g, " ").trim();
}
