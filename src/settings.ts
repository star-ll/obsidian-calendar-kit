import { DEFAULT_FORMATS } from "./core/naming";
import type { PeriodType, WeekStartSetting } from "./types";

export interface PeriodConfig {
  enabled: boolean;
  format: string;
  folder: string;
  template: string;
  useQuickAdd: boolean;
  quickAddChoice: string;
}

export interface CalendarSet {
  id: string;
  name: string;
  periods: Record<PeriodType, PeriodConfig>;
}

export interface CalendarKitSettings {
  locale: string;
  weekStart: WeekStartSetting;
  sets: CalendarSet[];
  activeSet: string;
  startupNote: PeriodType | "none";
  showLunar: boolean;
  showSolarTerms: boolean;
  showHolidays: boolean;
  showObserved: boolean;
  openOnStartup: boolean;
  showWeekNumber: boolean;
  wordsPerDot: number;
  confirmBeforeCreate: boolean;
  showHoverPreview: boolean;
  compactLayout: boolean;
  dimPastDays: boolean;
  autoScale: boolean;
}

export function newSetId(): string {
  return `set-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function makePeriods(): Record<PeriodType, PeriodConfig> {
  return {
    day: { enabled: true, format: DEFAULT_FORMATS.day, folder: "", template: "", useQuickAdd: false, quickAddChoice: "" },
    week: { enabled: true, format: DEFAULT_FORMATS.week, folder: "", template: "", useQuickAdd: false, quickAddChoice: "" },
    month: { enabled: true, format: DEFAULT_FORMATS.month, folder: "", template: "", useQuickAdd: false, quickAddChoice: "" },
    quarter: { enabled: true, format: DEFAULT_FORMATS.quarter, folder: "", template: "", useQuickAdd: false, quickAddChoice: "" },
    year: { enabled: true, format: DEFAULT_FORMATS.year, folder: "", template: "", useQuickAdd: false, quickAddChoice: "" },
  };
}

export function createCalendarSet(id: string, name: string): CalendarSet {
  return { id, name, periods: makePeriods() };
}

export function getActiveSet(settings: CalendarKitSettings): CalendarSet {
  return settings.sets.find((set) => set.id === settings.activeSet) ?? settings.sets[0];
}

export function getPeriodConfig(settings: CalendarKitSettings, type: PeriodType): PeriodConfig {
  return getActiveSet(settings).periods[type];
}

export const DEFAULT_SETTINGS: CalendarKitSettings = {
  locale: "en-US",
  weekStart: "locale",
  sets: [createCalendarSet("default", "Default")],
  activeSet: "default",
  startupNote: "none",
  showLunar: true,
  showSolarTerms: true,
  showHolidays: true,
  showObserved: true,
  openOnStartup: false,
  showWeekNumber: true,
  wordsPerDot: 250,
  confirmBeforeCreate: true,
  showHoverPreview: true,
  compactLayout: false,
  dimPastDays: false,
  autoScale: false,
};
