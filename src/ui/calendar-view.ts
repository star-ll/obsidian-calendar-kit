import { ItemView, TFile, WorkspaceLeaf } from "obsidian";
import type CalendarKitPlugin from "../main";
import type { CalendarKitSettings } from "../settings";
import { dayInfo } from "../core/locale";
import { addDays, isSameDay, isoWeekParts, quarterOf, startOfWeek } from "../core/period";
import { countOpenTasks, countWords } from "../core/words";
import type { DayInfo } from "../types";
import { ConfirmCreateModal } from "./confirm-create-modal";

export const VIEW_TYPE_CALENDAR = "calendar-kit-view";

interface DotCacheEntry {
  mtime: number;
  words: number;
  tasks: number;
}

type ViewMode = "month" | "year";

export class CalendarView extends ItemView {
  private cursor: Date = new Date();
  private mode: ViewMode = "month";
  private readonly dotCache = new Map<string, DotCacheEntry>();

  constructor(leaf: WorkspaceLeaf, private readonly plugin: CalendarKitPlugin) {
    super(leaf);
  }

  getViewType(): string {
    return VIEW_TYPE_CALENDAR;
  }

  getDisplayText(): string {
    return "Calendar Kit";
  }

  getIcon(): string {
    return "calendar-days";
  }

  async onOpen(): Promise<void> {
    this.render();
  }

  async onClose(): Promise<void> {
    // Nothing to clean up.
  }

  setCursor(date: Date): void {
    this.cursor = date;
    this.render();
  }

  render(): void {
    const container = this.contentEl;
    container.empty();
    container.addClass("calendar-kit");
    container.toggleClass("is-compact", this.plugin.settings.compactLayout);

    const settings = this.plugin.settings;
    const locale = this.plugin.locale();
    const messages = locale.messages;
    const weekStart = this.plugin.weekStart();
    const year = this.cursor.getFullYear();
    const month = this.cursor.getMonth();
    const first = new Date(year, month, 1);

    this.applyScale(container, settings.autoScale);

    const header = container.createDiv({ cls: "ck-header" });

    const previous = header.createEl("button", { cls: "ck-nav", text: "‹" });
    previous.setAttr("aria-label", messages.previousMonth);
    previous.onclick = () => {
      this.cursor = this.mode === "year" ? new Date(year - 1, 0, 1) : new Date(year, month - 1, 1);
      this.render();
    };

    const title = header.createDiv({
      cls: "ck-title",
      text: this.mode === "year" ? locale.yearTitle(first) : locale.monthTitle(first),
    });
    title.setAttr("title", this.mode === "year" ? messages.openYearlyNote : messages.openMonthlyNote);
    title.onclick = (event) => {
      void this.plugin.openPeriod(this.mode === "year" ? "year" : "month", first, {
        newSplit: isNewSplit(event),
      });
    };

    const next = header.createEl("button", { cls: "ck-nav", text: "›" });
    next.setAttr("aria-label", messages.nextMonth);
    next.onclick = () => {
      this.cursor = this.mode === "year" ? new Date(year + 1, 0, 1) : new Date(year, month + 1, 1);
      this.render();
    };

    const toolbar = container.createDiv({ cls: "ck-toolbar" });

    if (this.mode === "month") {
      const quarterButton = toolbar.createEl("button", {
        cls: "ck-chip",
        text: `Q${quarterOf(first)}`,
      });
      quarterButton.setAttr("title", messages.openQuarterlyNote);
      quarterButton.onclick = (event) => {
        void this.plugin.openPeriod("quarter", first, { newSplit: isNewSplit(event) });
      };
    } else {
      for (let quarter = 0; quarter < 4; quarter += 1) {
        const button = toolbar.createEl("button", { cls: "ck-chip", text: `Q${quarter + 1}` });
        button.setAttr("title", messages.openQuarterlyNote);
        button.onclick = (event) => {
          void this.plugin.openPeriod("quarter", new Date(year, quarter * 3, 1), {
            newSplit: isNewSplit(event),
          });
        };
      }
    }

    const modeButton = toolbar.createEl("button", {
      cls: "ck-chip",
      text: this.mode === "month" ? messages.yearView : messages.monthView,
    });
    modeButton.onclick = () => {
      this.mode = this.mode === "month" ? "year" : "month";
      this.render();
    };

    const todayButton = toolbar.createEl("button", { cls: "ck-chip", text: messages.today });
    todayButton.onclick = () => {
      this.cursor = new Date();
      this.render();
    };

    if (this.mode === "year") {
      this.renderYear(container, year, weekStart, settings, locale, messages);
    } else {
      this.renderMonth(container, first, weekStart, settings, locale, messages);
    }
  }

  private renderMonth(
    container: HTMLElement,
    first: Date,
    weekStart: number,
    settings: CalendarKitSettings,
    locale: ReturnType<CalendarKitPlugin["locale"]>,
    messages: ReturnType<CalendarKitPlugin["messages"]>
  ): void {
    const year = first.getFullYear();
    const month = first.getMonth();
    const gridStart = startOfWeek(first, weekStart);
    const showWeekNumbers = settings.showWeekNumber;

    const grid = container.createDiv({ cls: "ck-grid" });
    if (showWeekNumbers) grid.addClass("has-week-numbers");

    if (showWeekNumbers) grid.createDiv({ cls: "ck-week-head", text: "#" });
    for (let index = 0; index < 7; index += 1) {
      const weekday = (weekStart + index) % 7;
      grid.createDiv({ cls: "ck-weekday", text: locale.weekdayNamesShort[weekday] });
    }

    const today = new Date();
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());

    for (let row = 0; row < 6; row += 1) {
      const weekStartDate = addDays(gridStart, row * 7);

      if (showWeekNumbers) {
        const weekNumber = grid.createDiv({
          cls: "ck-week-number",
          text: String(isoWeekParts(weekStartDate).week),
        });
        weekNumber.setAttr("title", messages.openWeeklyNote);
        weekNumber.onclick = (event) => {
          void this.plugin.openPeriod("week", weekStartDate, { newSplit: isNewSplit(event) });
        };
      }

      for (let column = 0; column < 7; column += 1) {
        const date = addDays(weekStartDate, column);
        const cell = grid.createDiv({ cls: "ck-cell" });
        if (date.getMonth() !== month) cell.addClass("is-outside");
        if (isSameDay(date, today)) cell.addClass("is-today");
        if (settings.dimPastDays && date.getTime() < todayStart.getTime()) cell.addClass("is-past");

        cell.createDiv({ cls: "ck-day", text: String(date.getDate()) });

        const info = dayInfo(locale.details(date, { observed: settings.showObserved }), messages.workdayBadge);
        if (info && this.isVisible(info.kind, settings)) {
          const label = cell.createDiv({ cls: `ck-info is-${info.kind}`, text: info.text });
          label.setAttr("title", info.title ?? info.text);
        }

        const dots = cell.createDiv({ cls: "ck-dots" });
        this.renderDots(date, dots, settings.wordsPerDot);

        if (settings.showHoverPreview) {
          cell.addEventListener("mouseover", (event) => this.showPreview(event, date, cell));
        }

        cell.onclick = (event) => {
          const newSplit = isNewSplit(event);
          if (!this.plugin.noteExists("day", date) && settings.confirmBeforeCreate) {
            new ConfirmCreateModal(this.app, this.plugin, "day", date, newSplit).open();
            return;
          }
          void this.plugin.openPeriod("day", date, { newSplit });
        };
      }
    }
  }

  private renderYear(
    container: HTMLElement,
    year: number,
    weekStart: number,
    settings: CalendarKitSettings,
    locale: ReturnType<CalendarKitPlugin["locale"]>,
    messages: ReturnType<CalendarKitPlugin["messages"]>
  ): void {
    const grid = container.createDiv({ cls: "ck-year-grid" });
    const today = new Date();

    for (let month = 0; month < 12; month += 1) {
      const first = new Date(year, month, 1);
      const card = grid.createDiv({ cls: "ck-year-month" });

      const title = card.createDiv({ cls: "ck-year-month-title", text: locale.monthTitle(first) });
      title.onclick = (event) => {
        void this.plugin.openPeriod("month", first, { newSplit: isNewSplit(event) });
      };

      const mini = card.createDiv({ cls: "ck-mini-grid" });
      const offset = (first.getDay() - weekStart + 7) % 7;
      for (let blank = 0; blank < offset; blank += 1) {
        mini.createDiv({ cls: "ck-mini-cell is-empty" });
      }

      const days = new Date(year, month + 1, 0).getDate();
      for (let day = 1; day <= days; day += 1) {
        const date = new Date(year, month, day);
        const cell = mini.createDiv({ cls: "ck-mini-cell", text: String(day) });
        if (isSameDay(date, today)) cell.addClass("is-today");

        const info = dayInfo(locale.details(date, { observed: settings.showObserved }), messages.workdayBadge);
        if (info && this.isVisible(info.kind, settings)) {
          cell.setAttr("title", info.title ?? info.text);
          if (info.kind === "holiday" || info.kind === "workday") cell.addClass("is-holiday");
          else if (info.kind === "solar-term") cell.addClass("is-term");
          else if (info.kind === "festival") cell.addClass("is-festival");
        }

        cell.onclick = (event) => {
          const newSplit = isNewSplit(event);
          if (!this.plugin.noteExists("day", date) && settings.confirmBeforeCreate) {
            new ConfirmCreateModal(this.app, this.plugin, "day", date, newSplit).open();
            return;
          }
          void this.plugin.openPeriod("day", date, { newSplit });
        };
      }
    }
  }

  private applyScale(container: HTMLElement, autoScale: boolean): void {
    container.style.setProperty("zoom", "");
    if (!autoScale) return;

    requestAnimationFrame(() => {
      if (!container.isConnected) return;
      const width = container.clientWidth;
      if (width > 0) container.style.setProperty("zoom", String(Math.min(1, width / 340)));
    });
  }

  private isVisible(kind: DayInfo["kind"], settings: CalendarKitSettings): boolean {
    switch (kind) {
      case "holiday":
      case "workday":
        return settings.showHolidays;
      case "solar-term":
        return settings.showSolarTerms;
      default:
        return settings.showLunar;
    }
  }

  private renderDots(date: Date, container: HTMLElement, wordsPerDot: number): void {
    const path = this.plugin.service.path("day", date);
    const file = this.app.vault.getAbstractFileByPath(path);
    if (!(file instanceof TFile)) return;

    const cached = this.dotCache.get(path);
    if (cached && cached.mtime === file.stat.mtime) {
      this.paintDots(container, cached.words, cached.tasks, wordsPerDot);
      return;
    }

    void this.app.vault.cachedRead(file).then((content) => {
      if (!(file instanceof TFile)) return;
      const entry = { mtime: file.stat.mtime, words: countWords(content), tasks: countOpenTasks(content) };
      this.dotCache.set(path, entry);
      if (container.isConnected) this.paintDots(container, entry.words, entry.tasks, wordsPerDot);
    });
  }

  private paintDots(container: HTMLElement, words: number, tasks: number, wordsPerDot: number): void {
    container.empty();
    const filled = wordsPerDot > 0 ? Math.min(5, Math.ceil(words / wordsPerDot)) : 0;
    for (let index = 0; index < filled; index += 1) {
      container.createDiv({ cls: "ck-dot" });
    }
    if (tasks > 0) container.createDiv({ cls: "ck-dot is-open" });
  }

  private showPreview(event: MouseEvent, date: Date, target: HTMLElement): void {
    const path = this.plugin.service.path("day", date);
    const file = this.app.vault.getAbstractFileByPath(path);
    if (!(file instanceof TFile)) return;

    this.app.workspace.trigger("hover-link", {
      event,
      source: "calendar-kit",
      hoverParent: this,
      targetEl: target,
      linktext: file.path,
    });
  }
}

function isNewSplit(event: MouseEvent): boolean {
  return event.metaKey || event.ctrlKey;
}
