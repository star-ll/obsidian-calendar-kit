import assert from "node:assert/strict";
import { addPeriods, isoWeekParts, periodRange, quarterOf, startOfWeek } from "../src/core/period";
import { formatDate, formatPath } from "../src/core/naming";
import { dayInfo, resolveWeekStart } from "../src/core/locale";
import { renderTemplate } from "../src/core/template";
import { parsePeriodicNotes, planImport, previewPath } from "../src/core/migrate";
import { countOpenTasks, countWords } from "../src/core/words";
import { buildQuickAddParams } from "../src/core/quickadd";
import { enUS } from "../src/locales/en-US";
import { zhCN } from "../src/locales/zh-CN";

const mondayOf = (date: Date) => startOfWeek(date, 1);
const sundayOf = (date: Date) => startOfWeek(date, 0);

// Week boundaries.
assert.equal(mondayOf(new Date(2026, 11, 12)).getDay(), 1);
assert.equal(mondayOf(new Date(2026, 11, 12)).getDate(), 7);
assert.equal(sundayOf(new Date(2026, 11, 12)).getDay(), 0);
assert.equal(sundayOf(new Date(2026, 11, 12)).getDate(), 6);

// ISO week-year across New Year.
assert.deepEqual(isoWeekParts(new Date(2025, 11, 29)), { year: 2026, week: 1 });
assert.deepEqual(isoWeekParts(new Date(2026, 0, 1)), { year: 2026, week: 1 });

// Period ranges.
const month = periodRange("month", new Date(2026, 1, 17), 1);
assert.equal(month.start.getDate(), 1);
assert.equal(month.end.getDate(), 28);
assert.equal(quarterOf(new Date(2026, 4, 1)), 2);
const quarter = periodRange("quarter", new Date(2026, 4, 1), 1);
assert.equal(quarter.start.getMonth(), 3);
assert.equal(quarter.end.getMonth(), 5);
assert.equal(quarter.end.getDate(), 30);

// Period shifting.
assert.equal(addPeriods("month", new Date(2026, 0, 31), 1, 1).getMonth(), 1);
assert.equal(addPeriods("year", new Date(2026, 5, 1), 1, 1).getFullYear(), 2027);

// File name tokens.
assert.equal(formatDate(new Date(2026, 0, 5), "YYYY-MM-DD", zhCN, 1), "2026-01-05");
assert.equal(formatDate(new Date(2026, 11, 12), "GGGG-[W]ww", zhCN, 1), "2026-W50");
assert.equal(formatDate(new Date(2026, 4, 1), "YYYY-[Q]Q", zhCN, 1), "2026-Q2");
assert.equal(formatDate(new Date(2026, 0, 1), "MMMM D, YYYY", enUS, 0), "January 1, 2026");

// Locale defaults.
assert.equal(resolveWeekStart("locale", zhCN), 1);
assert.equal(resolveWeekStart("locale", enUS), 0);
assert.equal(resolveWeekStart("monday", enUS), 1);

// Chinese locale annotations.
const springFestival = zhCN.details(new Date(2026, 1, 15));
assert.equal(springFestival.holiday, "春节");
assert.equal(springFestival.workday, false);

const secondHolidayDay = zhCN.details(new Date(2026, 1, 16));
assert.equal(secondHolidayDay.holiday, "休");
assert.equal(secondHolidayDay.holidayTitle, "春节");

const lunarNewYear = zhCN.details(new Date(2026, 1, 17));
assert.equal(lunarNewYear.lunar, "正月");

const makeUpWorkday = zhCN.details(new Date(2026, 1, 14));
assert.equal(makeUpWorkday.workday, true);
assert.equal(dayInfo(makeUpWorkday)?.text, "班");

const winterSolstice = zhCN.details(new Date(2026, 11, 22));
assert.equal(winterSolstice.solarTerm, "冬至");

// English calendar annotations.
assert.equal(enUS.details(new Date(2026, 10, 26)).holiday, "Thanksgiving");
assert.equal(enUS.details(new Date(2026, 6, 4)).holiday, "Independence Day");

// Template rendering.
assert.equal(renderTemplate("A {{title}} {{missing}}", { title: "T" }), "A T ");

console.log("All tests passed.");

// US observed dates.
assert.equal(enUS.details(new Date(2026, 6, 3)).holiday, "Independence Day (observed)");
assert.equal(enUS.details(new Date(2026, 6, 4)).holiday, "Independence Day");
assert.equal(enUS.details(new Date(2022, 11, 26)).holiday, "Christmas Day (observed)");
assert.equal(enUS.details(new Date(2022, 11, 25)).holiday, "Christmas Day");
assert.equal(enUS.details(new Date(2027, 0, 1)).holiday, "New Year's Day");
assert.equal(enUS.details(new Date(2026, 11, 25)).holiday, "Christmas Day");
assert.equal(enUS.details(new Date(2026, 6, 3), { observed: false }).holiday, undefined);

// Merged Chinese holiday data keeps multiple years.
assert.equal(zhCN.details(new Date(2025, 0, 1)).holiday, "元旦");
assert.equal(zhCN.details(new Date(2026, 9, 1)).holiday, "国庆节");

// External settings migration planning.
const periodicNotesJson = JSON.stringify({
  activeCalendarSet: "default",
  weekStart: "monday",
  calendarSets: [
    {
      id: "default",
      day: { enabled: true, format: "YYYY-MM-DD", folder: "Journal/Daily", templatePath: "Templates/Daily.md" },
      week: { enabled: true, format: "gggg-[W]ww", folder: "Journal/Weekly", templatePath: "" },
      month: { enabled: false, format: "YYYY-MM", folder: "Journal/Monthly", templatePath: "" },
    },
  ],
});
const parsed = parsePeriodicNotes(periodicNotesJson);
assert.ok(parsed);
const plan = planImport(parsed);
assert.ok(plan);
assert.equal(plan.rows.length, 3);
const importedSet = plan.settings.sets[0];
assert.equal(importedSet.periods.day.format, "YYYY-MM-DD");
assert.equal(importedSet.periods.week.folder, "Journal/Weekly");
assert.equal(importedSet.periods.day.template, "Templates/Daily.md");
assert.equal(plan.settings.weekStart, "monday");
assert.equal(plan.settings.activeSet, importedSet.id);
assert.equal(
  previewPath({ type: "day", format: "YYYY-MM-DD", folder: "Journal/Daily" }, zhCN, 1, new Date(2026, 1, 17)),
  "Journal/Daily/2026-02-17.md"
);
assert.equal(parsePeriodicNotes("not json"), null);

// Week tokens (ww = locale week, WW = ISO week).
assert.equal(formatDate(new Date(2026, 11, 31), "gggg-[W]ww", zhCN, 1), "2026-W53");
assert.equal(formatDate(new Date(2027, 0, 1), "gggg-[W]ww", enUS, 0), "2027-W01");
assert.equal(formatDate(new Date(2025, 11, 29), "GGGG-[W]WW", zhCN, 1), "2026-W01");

// File-name patterns may contain folders.
assert.equal(formatPath(new Date(2026, 1, 17), "YYYY/MM/DD", zhCN, 1), "2026/02/17");

// Time tokens and template format arguments.
assert.equal(formatDate(new Date(2026, 1, 17, 9, 5, 3), "HH:mm:ss", zhCN, 1), "09:05:03");
assert.equal(
  renderTemplate("{{date:YYYY}}/{{time}}", {}, (key, format) => {
    if (key === "date" && format) return "2026";
    if (key === "time") return "09:05";
    return undefined;
  }),
  "2026/09:05"
);

// Week starts on any weekday.
assert.equal(resolveWeekStart("saturday", zhCN), 6);
assert.equal(resolveWeekStart("tuesday", enUS), 2);

// Word counting for CJK + Latin, and open tasks.
assert.equal(countWords("hello world 中文"), 4);
assert.equal(countOpenTasks("- [ ] a\n- [x] b\n  * [ ] c"), 2);

// Multiple calendar sets import and active-set selection.
const multiSetJson = JSON.stringify({
  activeCalendarSet: "work",
  calendarSets: [
    { id: "personal", day: { format: "YYYY-MM-DD", folder: "Personal" } },
    { id: "work", day: { format: "YYYY/MM/DD", folder: "Work" } },
  ],
});
const multiParsed = parsePeriodicNotes(multiSetJson);
assert.ok(multiParsed);
const multiPlan = planImport(multiParsed);
assert.ok(multiPlan);
assert.equal(multiPlan.settings.sets.length, 2);
assert.equal(multiPlan.settings.activeSet, "work");
assert.equal(multiPlan.settings.sets[1].periods.day.folder, "Work");

// Localized year titles.
assert.equal(zhCN.yearTitle(new Date(2026, 0, 1)), "2026年");
assert.equal(enUS.yearTitle(new Date(2026, 0, 1)), "2026");

// QuickAdd variables.
const quickAddDay = buildQuickAddParams(
  "day",
  periodRange("day", new Date(2026, 1, 17), 1),
  "2026-02-17",
  "每日",
  zhCN,
  1
);
assert.equal(quickAddDay.chineseYear, "丙午马年");
assert.equal(quickAddDay.chineseMonth, "正月");
assert.equal(quickAddDay.chineseDay, "初一");
assert.equal(quickAddDay.festivals, "春节");
assert.equal(quickAddDay.dateStr, "2026-02-17 春节");

const quickAddWeek = buildQuickAddParams(
  "week",
  periodRange("week", new Date(2026, 1, 17), 1),
  "2026-W08",
  "每周",
  zhCN,
  1
);
assert.equal(quickAddWeek.start, "2026-02-16");
assert.equal(quickAddWeek.end, "2026-02-22");
assert.equal(quickAddWeek.prevStart, "2026-02-09");
