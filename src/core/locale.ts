import type { DayDetails, DayInfo, PeriodType, WeekStartSetting } from "../types";
import type { DateRange } from "./period";
import { isoWeekParts } from "./period";
import type { Messages } from "../i18n/types";

export interface DayOptions {
  /** Whether to surface observed dates (for regions that shift weekend holidays). */
  observed?: boolean;
}

export interface LocalePack {
  id: string;
  name: string;
  /** 0 = Sunday, 1 = Monday */
  weekStart: number;
  monthNames: string[];
  monthNamesShort: string[];
  /** Index 0 = Sunday, matching Date#getDay. */
  weekdayNames: string[];
  weekdayNamesShort: string[];
  messages: Messages;
  details(date: Date, options?: DayOptions): DayDetails;
  monthTitle(date: Date): string;
  yearTitle(date: Date): string;
  periodTitle(type: PeriodType, range: DateRange): string;
}

/** Picks the most important annotation for a calendar cell. */
export function dayInfo(details: DayDetails, workdayBadge = "班"): DayInfo | null {
  if (details.holiday) {
    return {
      text: details.workday ? workdayBadge : (details.holidayShort ?? details.holiday),
      title: details.holidayTitle ?? details.holiday,
      kind: details.workday ? "workday" : "holiday",
    };
  }
  if (details.solarTerm) return { text: details.solarTerm, kind: "solar-term" };
  if (details.festival) return { text: details.festival, kind: "festival" };
  if (details.lunar) return { text: details.lunar, kind: "lunar" };
  return null;
}

const WEEKDAY_INDEX: Record<Exclude<WeekStartSetting, "locale">, number> = {
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
};

export function resolveWeekStart(preference: WeekStartSetting, locale: LocalePack): number {
  if (preference === "locale") return locale.weekStart;
  return WEEKDAY_INDEX[preference] ?? locale.weekStart;
}

export function weekTitle(range: DateRange, locale: LocalePack): string {
  const { week, year } = isoWeekParts(range.start);
  return locale.id === "zh-CN" ? `${year}年第${week}周` : `Week ${week}, ${year}`;
}
