import { Lunar } from "lunar-javascript";
import type { DayOptions, LocalePack } from "../core/locale";
import type { DayDetails, PeriodType } from "../types";
import type { DateRange } from "../core/period";
import { addDays, dateKey, isoWeekParts, quarterOf } from "../core/period";
import { zh } from "../i18n/zh";
import holidayData from "./data/zh-CN-holidays.json";

interface HolidayRecord {
  name: string;
  date: string;
  isOffDay: boolean;
}

const holidayByDate = new Map<string, HolidayRecord>();
for (const days of Object.values(holidayData.years) as HolidayRecord[][]) {
  for (const record of days) holidayByDate.set(record.date, record);
}

const MONTHS = ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"];
const WEEKDAYS = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

export const zhCN: LocalePack = {
  id: "zh-CN",
  name: "简体中文",
  weekStart: 1,
  monthNames: MONTHS,
  monthNamesShort: MONTHS,
  weekdayNames: WEEKDAYS,
  weekdayNamesShort: WEEKDAYS,
  messages: zh,

  details(date: Date, _options?: DayOptions): DayDetails {
    const record = holidayByDate.get(dateKey(date));
    const lunar = Lunar.fromDate(date);
    const festival = lunar.getFestivals()[0] ?? lunar.getOtherFestivals()[0];
    const solarTerm = lunar.getJieQi();
    const lunarLabel = lunar.getDay() === 1 ? `${lunar.getMonthInChinese()}月` : lunar.getDayInChinese();

    let holiday = record?.name;
    if (record && record.isOffDay) {
      const previous = holidayByDate.get(dateKey(addDays(date, -1)));
      if (previous && previous.isOffDay && previous.name === record.name) holiday = zh.restBadge;
    }

    return {
      holiday,
      holidayTitle: record?.name,
      workday: record ? !record.isOffDay : undefined,
      solarTerm: solarTerm || undefined,
      festival: festival || undefined,
      lunar: lunarLabel,
    };
  },

  monthTitle(date: Date): string {
    return `${date.getFullYear()}年${date.getMonth() + 1}月`;
  },

  yearTitle(date: Date): string {
    return `${date.getFullYear()}年`;
  },

  periodTitle(type: PeriodType, range: DateRange): string {
    const start = range.start;
    switch (type) {
      case "day":
        return `${start.getFullYear()}年${start.getMonth() + 1}月${start.getDate()}日`;
      case "week": {
        const { week, year } = isoWeekParts(start);
        return `${year}年第${week}周`;
      }
      case "month":
        return `${start.getFullYear()}年${start.getMonth() + 1}月`;
      case "quarter":
        return `${start.getFullYear()}年第${quarterOf(start)}季度`;
      case "year":
        return `${start.getFullYear()}年`;
    }
  },
};
