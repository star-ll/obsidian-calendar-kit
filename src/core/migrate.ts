import type { App } from "obsidian";
import { createCalendarSet, newSetId, type CalendarKitSettings, type CalendarSet } from "../settings";
import type { PeriodType, WeekStartSetting } from "../types";
import { PERIOD_TYPES } from "../types";
import { DEFAULT_FORMATS, formatDate, sanitizeFilename } from "./naming";
import type { LocalePack } from "./locale";
import { periodRange } from "./period";

export interface PeriodicConfig {
  enabled?: boolean;
  openAtStartup?: boolean;
  format?: string;
  folder?: string;
  templatePath?: string;
}

export interface PeriodicSet {
  id?: string;
  ctime?: string;
  day?: PeriodicConfig;
  week?: PeriodicConfig;
  month?: PeriodicConfig;
  quarter?: PeriodicConfig;
  year?: PeriodicConfig;
}

export interface PeriodicNotesData {
  activeCalendarSet?: string;
  calendarSets?: PeriodicSet[];
  weekStart?: string;
}

export interface ImportRow {
  type: PeriodType;
  format: string;
  folder: string;
  template: string;
}

export interface ImportPlan {
  rows: ImportRow[];
  settings: Partial<CalendarKitSettings> & { sets: CalendarSet[]; activeSet: string };
  sets: string[];
  setIndex: number;
}

export interface DailyNotesImport {
  format: string;
  folder: string;
  template: string;
}

const WEEK_STARTS: WeekStartSetting[] = [
  "locale", "sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday",
];

export function parsePeriodicNotes(raw: string): PeriodicNotesData | null {
  try {
    const data = JSON.parse(raw) as PeriodicNotesData;
    if (!data || !Array.isArray(data.calendarSets) || data.calendarSets.length === 0) return null;
    return data;
  } catch {
    return null;
  }
}

export async function readPeriodicNotes(app: App): Promise<PeriodicNotesData | null> {
  const path = `${app.vault.configDir}/plugins/periodic-notes/data.json`;
  if (!(await app.vault.adapter.exists(path))) return null;
  return parsePeriodicNotes(await app.vault.adapter.read(path));
}

export function planDailyNotesImport(app: App): DailyNotesImport | null {
  const internal = app as unknown as {
    internalPlugins?: {
      getPluginById?: (id: string) => {
        instance?: { options?: { folder?: string; format?: string; template?: string } };
      } | null;
    };
  };
  const options = internal.internalPlugins?.getPluginById?.("daily-notes")?.instance?.options;
  if (!options) return null;

  return {
    folder: options.folder ?? "",
    format: options.format || DEFAULT_FORMATS.day,
    template: options.template ?? "",
  };
}

function convertSet(raw: PeriodicSet, index: number): CalendarSet {
  const set = createCalendarSet(raw.id ?? newSetId(), raw.id ?? `Set ${index + 1}`);
  for (const type of PERIOD_TYPES) {
    const config = raw[type];
    if (!config) continue;
    set.periods[type] = {
      enabled: config.enabled ?? true,
      format: config.format || DEFAULT_FORMATS[type],
      folder: config.folder ?? "",
      template: config.templatePath ?? "",
      useQuickAdd: false,
      quickAddChoice: "",
    };
  }
  return set;
}

export function planImport(data: PeriodicNotesData, setIndex = 0): ImportPlan | null {
  const rawSets = data.calendarSets ?? [];
  if (rawSets.length === 0) return null;

  const sets = rawSets.map(convertSet);
  const index = Math.min(Math.max(setIndex, 0), sets.length - 1);
  const set = sets[index];

  const rows: ImportRow[] = [];
  for (const type of PERIOD_TYPES) {
    const config = rawSets[index][type];
    if (!config) continue;
    rows.push({
      type,
      format: set.periods[type].format,
      folder: set.periods[type].folder,
      template: set.periods[type].template,
    });
  }
  if (rows.length === 0) return null;

  const settings = { sets, activeSet: sets[0].id } as Partial<CalendarKitSettings> & { sets: CalendarSet[]; activeSet: string };
  const active = sets.find((candidate) => candidate.id === data.activeCalendarSet);
  settings.activeSet = active?.id ?? sets[0].id;
  if (typeof data.weekStart === "string" && WEEK_STARTS.includes(data.weekStart as WeekStartSetting)) {
    settings.weekStart = data.weekStart as WeekStartSetting;
  }

  return {
    rows,
    settings,
    sets: sets.map((candidate) => candidate.name),
    setIndex: index,
  };
}

export function previewPath(
  row: Pick<ImportRow, "type" | "format" | "folder">,
  locale: LocalePack,
  weekStart: number,
  date: Date
): string {
  const { start } = periodRange(row.type, date, weekStart);
  const name = formatDate(start, row.format, locale, weekStart)
    .split("/")
    .map((segment) => sanitizeFilename(segment))
    .filter((segment) => segment.length > 0)
    .join("/");
  const folder = row.folder.trim().replace(/^\/+|\/+$/g, "");
  return [folder, `${name}.md`].filter(Boolean).join("/");
}
