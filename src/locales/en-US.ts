import type { DayOptions, LocalePack } from "../core/locale";
import type { DayDetails, PeriodType } from "../types";
import type { DateRange } from "../core/period";
import { addDays, isSameDay, isoWeekParts, quarterOf } from "../core/period";
import { en } from "../i18n/en";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const WEEKDAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

interface Holiday {
  name: string;
  short: string;
  date: Date;
}

function nthWeekdayOfMonth(year: number, month: number, weekday: number, nth: number): number {
  const first = new Date(year, month, 1);
  const offset = (weekday - first.getDay() + 7) % 7;
  return 1 + offset + (nth - 1) * 7;
}

function lastWeekdayOfMonth(year: number, month: number, weekday: number): number {
  const last = new Date(year, month + 1, 0);
  const offset = (last.getDay() - weekday + 7) % 7;
  return last.getDate() - offset;
}

function holidaysForYear(year: number): Holiday[] {
  return [
    { name: "New Year's Day", short: "New Year", date: new Date(year, 0, 1) },
    { name: "Martin Luther King Jr. Day", short: "MLK Day", date: new Date(year, 0, nthWeekdayOfMonth(year, 0, 1, 3)) },
    { name: "Presidents' Day", short: "Presidents", date: new Date(year, 1, nthWeekdayOfMonth(year, 1, 1, 3)) },
    { name: "Memorial Day", short: "Memorial", date: new Date(year, 4, lastWeekdayOfMonth(year, 4, 1)) },
    { name: "Juneteenth", short: "Juneteenth", date: new Date(year, 5, 19) },
    { name: "Independence Day", short: "July 4", date: new Date(year, 6, 4) },
    { name: "Labor Day", short: "Labor", date: new Date(year, 8, nthWeekdayOfMonth(year, 8, 1, 1)) },
    { name: "Columbus Day", short: "Columbus", date: new Date(year, 9, nthWeekdayOfMonth(year, 9, 1, 2)) },
    { name: "Veterans Day", short: "Veterans", date: new Date(year, 10, 11) },
    { name: "Thanksgiving", short: "Thanks", date: new Date(year, 10, nthWeekdayOfMonth(year, 10, 4, 4)) },
    { name: "Christmas Day", short: "Christmas", date: new Date(year, 11, 25) },
  ];
}

/** Saturday -> Friday, Sunday -> Monday. */
function observedDate(date: Date): Date {
  const day = date.getDay();
  if (day === 6) return addDays(date, -1);
  if (day === 0) return addDays(date, 1);
  return date;
}

function holidayFor(date: Date, includeObserved: boolean): { name: string; short: string } | undefined {
  const year = date.getFullYear();
  for (const candidateYear of [year - 1, year, year + 1]) {
    for (const holiday of holidaysForYear(candidateYear)) {
      if (includeObserved && isSameDay(observedDate(holiday.date), date) && !isSameDay(holiday.date, date)) {
        return { name: `${holiday.name} (observed)`, short: "Obs." };
      }
      if (isSameDay(holiday.date, date)) {
        return { name: holiday.name, short: holiday.short };
      }
    }
  }
  return undefined;
}

export const enUS: LocalePack = {
  id: "en-US",
  name: "English (United States)",
  weekStart: 0,
  monthNames: MONTHS,
  monthNamesShort: MONTHS_SHORT,
  weekdayNames: WEEKDAYS,
  weekdayNamesShort: WEEKDAYS_SHORT,
  messages: en,

  details(date: Date, options?: DayOptions): DayDetails {
    const holiday = holidayFor(date, options?.observed !== false);
    return holiday ? { holiday: holiday.name, holidayShort: holiday.short } : {};
  },

  monthTitle(date: Date): string {
    return `${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
  },

  yearTitle(date: Date): string {
    return String(date.getFullYear());
  },

  periodTitle(type: PeriodType, range: DateRange): string {
    const start = range.start;
    switch (type) {
      case "day":
        return `${WEEKDAYS[start.getDay()]}, ${MONTHS[start.getMonth()]} ${start.getDate()}, ${start.getFullYear()}`;
      case "week": {
        const { week, year } = isoWeekParts(start);
        return `Week ${week}, ${year}`;
      }
      case "month":
        return `${MONTHS[start.getMonth()]} ${start.getFullYear()}`;
      case "quarter":
        return `Q${quarterOf(start)} ${start.getFullYear()}`;
      case "year":
        return String(start.getFullYear());
    }
  },
};
