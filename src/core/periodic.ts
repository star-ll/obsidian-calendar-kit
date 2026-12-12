import { App, TFile, TFolder, normalizePath } from "obsidian";
import { getPeriodConfig, type CalendarKitSettings } from "../settings";
import type { PeriodType } from "../types";
import { DEFAULT_FORMATS, formatDate, formatPath } from "./naming";
import { addDays, addPeriods, isoWeekParts, periodRange, quarterOf, startOfWeek, type DateRange } from "./period";
import { renderTemplate } from "./template";
import type { LocalePack } from "./locale";
import { buildQuickAddParams } from "./quickadd";

const DATE = "YYYY-MM-DD";

export class PeriodicService {
  constructor(
    private readonly app: App,
    private readonly getSettings: () => CalendarKitSettings,
    private readonly getLocale: () => LocalePack,
    private readonly getWeekStart: () => number
  ) {}

  range(type: PeriodType, date: Date): DateRange {
    return periodRange(type, date, this.getWeekStart());
  }

  filename(type: PeriodType, date: Date): string {
    const config = getPeriodConfig(this.getSettings(), type);
    const pattern = config.format || DEFAULT_FORMATS[type];
    const start = this.range(type, date).start;
    const relative = formatPath(start, pattern, this.getLocale(), this.getWeekStart());
    return relative || formatPath(start, DEFAULT_FORMATS[type], this.getLocale(), this.getWeekStart());
  }

  path(type: PeriodType, date: Date): string {
    const config = getPeriodConfig(this.getSettings(), type);
    const folder = (config.folder ?? "").trim().replace(/^\/+|\/+$/g, "");
    const name = this.filename(type, date);
    return normalizePath([folder, `${name}.md`].filter(Boolean).join("/"));
  }

  exists(type: PeriodType, date: Date): boolean {
    return this.app.vault.getAbstractFileByPath(this.path(type, date)) instanceof TFile;
  }

  async ensure(type: PeriodType, date: Date): Promise<TFile | null> {
    const path = this.path(type, date);
    const existing = this.app.vault.getAbstractFileByPath(path);
    if (existing instanceof TFile) return existing;

    const config = getPeriodConfig(this.getSettings(), type);
    if (config.useQuickAdd && config.quickAddChoice) {
      const handled = await this.runQuickAdd(type, date, config.quickAddChoice);
      if (handled) return null;
    }

    await this.ensureFolder(path);
    const content = await this.buildContent(type, date);
    return this.app.vault.create(path, content);
  }

  private async runQuickAdd(type: PeriodType, date: Date, choice: string): Promise<boolean> {
    const api = (this.app as unknown as {
      plugins?: {
        plugins?: Record<string, { api?: { executeChoice?: (choiceName: string, params: Record<string, string | number>) => unknown } }>;
      };
    }).plugins?.plugins?.quickadd?.api;

    if (!api?.executeChoice) return false;

    try {
      const range = this.range(type, date);
      const filename = this.filename(type, date).split("/").pop() ?? "";
      const params = buildQuickAddParams(
        type,
        range,
        filename,
        this.getLocale().messages.periodNames[type],
        this.getLocale(),
        this.getWeekStart()
      );
      await api.executeChoice(choice, params);
      return true;
    } catch {
      return false;
    }
  }

  private async ensureFolder(path: string): Promise<void> {
    const parts = path.split("/").slice(0, -1);
    for (let index = 1; index <= parts.length; index += 1) {
      const folderPath = parts.slice(0, index).join("/");
      if (this.app.vault.getAbstractFileByPath(folderPath) instanceof TFolder) continue;
      try {
        await this.app.vault.createFolder(folderPath);
      } catch {
        // Folder may have been created concurrently; ignore.
      }
    }
  }

  private async buildContent(type: PeriodType, date: Date): Promise<string> {
    const settings = this.getSettings();
    const locale = this.getLocale();
    const weekStart = this.getWeekStart();
    const range = this.range(type, date);
    const relative = this.filename(type, date);
    const title = relative.split("/").pop() ?? relative;

    let template = "";
    const templatePath = (getPeriodConfig(settings, type).template || "").trim();
    if (templatePath) {
      const file = this.app.vault.getAbstractFileByPath(normalizePath(templatePath));
      if (file instanceof TFile) template = await this.app.vault.read(file);
    }
    if (!template) template = "# {{title}}\n\n{{date}} {{weekday}}\n";

    const details = locale.details(range.start, { observed: settings.showObserved });
    const previous = addPeriods(type, range.start, -1, weekStart);
    const next = addPeriods(type, range.start, 1, weekStart);
    const context: Record<string, string> = {
      title,
      date: formatDate(range.start, DATE, locale, weekStart),
      period: locale.periodTitle(type, range),
      start: formatDate(range.start, DATE, locale, weekStart),
      end: formatDate(range.end, DATE, locale, weekStart),
      weekStart: formatDate(range.start, DATE, locale, weekStart),
      weekEnd: formatDate(range.end, DATE, locale, weekStart),
      prev: formatDate(previous, DATE, locale, weekStart),
      next: formatDate(next, DATE, locale, weekStart),
      weekday: locale.weekdayNames[range.start.getDay()],
      year: String(range.start.getFullYear()),
      month: String(range.start.getMonth() + 1),
      day: String(range.start.getDate()),
      quarter: String(quarterOf(range.start)),
      isoWeek: String(isoWeekParts(range.start).week),
      lunar: details.lunar ?? "",
      solarTerm: details.solarTerm ?? "",
      holiday: details.holiday ?? "",
      workday: details.workday ? "1" : "",
    };

    const now = new Date();
    const weekdayTags: Record<string, number> = {
      sunday: 0,
      monday: 1,
      tuesday: 2,
      wednesday: 3,
      thursday: 4,
      friday: 5,
      saturday: 6,
    };

    const resolveTag = (key: string, format?: string): string | undefined => {
      if (key === "date") {
        return formatDate(range.start, format ?? DATE, locale, weekStart);
      }
      if (key === "time") {
        return formatDate(now, format ?? "HH:mm", locale, weekStart);
      }
      if (key === "yesterday") {
        return formatDate(addDays(range.start, -1), format ?? DATE, locale, weekStart);
      }
      if (key === "tomorrow") {
        return formatDate(addDays(range.start, 1), format ?? DATE, locale, weekStart);
      }
      if (key in weekdayTags) {
        const weekStartDate = startOfWeek(range.start, weekStart);
        const offset = (weekdayTags[key] - weekStart + 7) % 7;
        return formatDate(addDays(weekStartDate, offset), format ?? DATE, locale, weekStart);
      }
      return undefined;
    };

    return renderTemplate(template, context, resolveTag);
  }
}
