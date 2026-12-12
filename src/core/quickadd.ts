import { Lunar, Solar } from "lunar-javascript";
import type { PeriodType } from "../types";
import type { DateRange } from "./period";
import { addPeriods, periodRange } from "./period";
import type { LocalePack } from "./locale";
import { formatDate } from "./naming";

export type QuickAddParams = Record<string, string | number>;

/** Variables passed to QuickAdd choices. */
export function buildQuickAddParams(
  type: PeriodType,
  range: DateRange,
  filename: string,
  label: string,
  locale: LocalePack,
  weekStart: number
): QuickAddParams {
  const start = range.start;
  const params: QuickAddParams = {
    filename,
    year: start.getFullYear(),
    month: start.getMonth() + 1,
    label,
  };

  if (type === "day") {
    const lunar = Lunar.fromDate(start);
    const solar = Solar.fromDate(start);
    const chineseYear = `${lunar.getYearInGanZhi()}${lunar.getYearShengXiao()}年`;
    const chineseMonth = `${lunar.getMonthInChinese()}月`;
    const chineseDay = lunar.getDayInChinese();
    const solarTerm = lunar.getJieQi() || "";
    const festivals = [...lunar.getFestivals(), ...solar.getFestivals()][0] ?? "";
    const lunarText = `${chineseYear}${chineseMonth}${chineseDay}${solarTerm ? ` ${solarTerm}` : ""}`;

    params.chineseYear = chineseYear;
    params.chineseMonth = chineseMonth;
    params.chineseDay = chineseDay;
    params.solarTerm = solarTerm;
    params.festivals = festivals;
    params.lunar = lunarText;
    params.dateStr = festivals ? `${filename} ${festivals}` : filename;
  } else {
    const previous = periodRange(type, addPeriods(type, start, -1, weekStart), weekStart);
    params.start = formatDate(start, "YYYY-MM-DD", locale, weekStart);
    params.end = formatDate(range.end, "YYYY-MM-DD", locale, weekStart);
    params.prevStart = formatDate(previous.start, "YYYY-MM-DD", locale, weekStart);
    params.prevEnd = formatDate(previous.end, "YYYY-MM-DD", locale, weekStart);
  }

  return params;
}
