import { Notice, Plugin, WorkspaceLeaf, type Command } from "obsidian";
import { resolveWeekStart, type LocalePack } from "./core/locale";
import { addPeriods } from "./core/period";
import { PeriodicService } from "./core/periodic";
import { planDailyNotesImport, readPeriodicNotes } from "./core/migrate";
import { getLocale } from "./locales";
import {
  createCalendarSet,
  DEFAULT_SETTINGS,
  getActiveSet,
  getPeriodConfig,
  newSetId,
  type CalendarKitSettings,
  type CalendarSet,
  type PeriodConfig,
} from "./settings";
import type { PeriodType } from "./types";
import { PERIOD_TYPES } from "./types";
import { CalendarView, VIEW_TYPE_CALENDAR } from "./ui/calendar-view";
import { ImportModal } from "./ui/import-modal";
import { CalendarKitSettingTab } from "./ui/settings-tab";
import { CalendarSetModal } from "./ui/set-switcher-modal";
import { DEFAULT_FORMATS } from "./core/naming";

export default class CalendarKitPlugin extends Plugin {
  settings!: CalendarKitSettings;
  service!: PeriodicService;

  private ribbonEl: HTMLElement | null = null;
  private registeredCommands: string[] = [];
  private currentLocaleId = "";
  private readonly pathIndexCache = new Map<PeriodType, Map<string, Date>>();

  async onload(): Promise<void> {
    await this.loadSettings();
    this.currentLocaleId = this.settings.locale;
    this.service = new PeriodicService(
      this.app,
      () => this.settings,
      () => this.locale(),
      () => this.weekStart()
    );

    this.registerView(VIEW_TYPE_CALENDAR, (leaf: WorkspaceLeaf) => new CalendarView(leaf, this));

    this.ribbonEl = this.addRibbonIcon("calendar-days", this.messages().ribbonOpenCalendar, () => {
      void this.activateView();
    });

    this.registerCommands();
    this.addSettingTab(new CalendarKitSettingTab(this.app, this));

    this.app.workspace.onLayoutReady(() => {
      if (this.settings.startupNote !== "none" && getPeriodConfig(this.settings, this.settings.startupNote).enabled) {
        void this.openPeriod(this.settings.startupNote, new Date());
      } else if (this.settings.openOnStartup) {
        void this.activateView();
      }
    });
  }

  onunload(): void {
    this.app.workspace.detachLeavesOfType(VIEW_TYPE_CALENDAR);
  }

  locale(): LocalePack {
    return getLocale(this.settings.locale);
  }

  messages() {
    return this.locale().messages;
  }

  weekStart(): number {
    return resolveWeekStart(this.settings.weekStart, this.locale());
  }

  noteExists(type: PeriodType, date: Date): boolean {
    return this.service.exists(type, date);
  }

  async openPeriod(type: PeriodType, date: Date, options?: { newSplit?: boolean }): Promise<void> {
    if (!getPeriodConfig(this.settings, type).enabled) {
      new Notice(this.messages().periodDisabled.replace("{period}", this.messages().periodNames[type]));
      return;
    }

    try {
      const file = await this.service.ensure(type, date);
      if (file) {
        let leaf = this.app.workspace.getLeaf(false);
        if (options?.newSplit) {
          leaf = this.app.workspace.getLeaf("split");
        } else if (leaf.view.getViewType() !== "markdown") {
          leaf = this.app.workspace.getLeaf("tab");
        }
        await leaf.openFile(file);
      }
      this.refreshViews();
    } catch (error) {
      new Notice(this.messages().noticeOpenFailed.replace("{error}", String(error)));
    }
  }

  async activateView(): Promise<void> {
    const existing = this.app.workspace.getLeavesOfType(VIEW_TYPE_CALENDAR);
    if (existing.length > 0) {
      this.app.workspace.revealLeaf(existing[0]);
      return;
    }

    const leaf = this.app.workspace.getRightLeaf(false);
    if (!leaf) return;

    await leaf.setViewState({ type: VIEW_TYPE_CALENDAR, active: true });
    this.app.workspace.revealLeaf(leaf);
  }

  openSetSwitcher(): void {
    new CalendarSetModal(this.app, this.settings.sets, (set) => {
      this.switchCalendarSet(set.id);
    }).open();
  }

  switchCalendarSet(id: string): void {
    if (!this.settings.sets.some((set) => set.id === id)) return;
    this.settings.activeSet = id;
    void this.saveSettings();
  }

  async openImportDialog(): Promise<void> {
    try {
      const data = await readPeriodicNotes(this.app);
      new ImportModal(this.app, this, data).open();
    } catch (error) {
      new Notice(this.messages().noticeImportFailed.replace("{error}", String(error)));
    }
  }

  async openDailyNotesImport(): Promise<void> {
    const plan = planDailyNotesImport(this.app);
    if (!plan) {
      new Notice(this.messages().noticeImportFailed.replace("{error}", "Daily Notes"));
      return;
    }

    const set = getActiveSet(this.settings);
    set.periods.day = {
      ...set.periods.day,
      format: plan.format,
      folder: plan.folder,
      template: plan.template,
    };
    this.settings.sets = this.settings.sets.map((candidate) =>
      candidate.id === set.id ? set : candidate
    );
    await this.saveSettings();
    new Notice(this.messages().noticeImportedDaily);
  }

  async applyImport(settings: Partial<CalendarKitSettings>, notice?: string): Promise<void> {
    this.settings = { ...this.settings, ...settings };
    if (!this.settings.sets.some((set) => set.id === this.settings.activeSet)) {
      this.settings.activeSet = this.settings.sets[0]?.id ?? "default";
    }
    await this.saveSettings();
    new Notice(notice ?? this.messages().noticeImported);
  }

  refreshViews(): void {
    for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE_CALENDAR)) {
      const view = leaf.view;
      if (view instanceof CalendarView) view.render();
    }
  }

  async loadSettings(): Promise<void> {
    const data = (await this.loadData()) as Record<string, unknown> | null;
    this.settings = migrateSettings(data);
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
    this.pathIndexCache.clear();

    const localeChanged = this.currentLocaleId !== this.settings.locale;
    this.currentLocaleId = this.settings.locale;
    if (localeChanged) {
      this.registerCommands();
      this.ribbonEl?.setAttribute("aria-label", this.messages().ribbonOpenCalendar);
    }

    this.refreshViews();
  }

  private registerCommands(): void {
    const commands = (this.app as unknown as { commands: { removeCommand(id: string): void } }).commands;
    for (const id of this.registeredCommands) commands.removeCommand(id);
    this.registeredCommands = [];

    const messages = this.messages();
    this.trackCommand({
      id: "open-calendar",
      name: messages.commandOpenCalendar,
      callback: () => {
        void this.activateView();
      },
    });

    for (const type of PERIOD_TYPES) {
      const periodName = messages.periodNames[type];
      this.trackCommand({
        id: `open-${type}-note`,
        name: messages.commandOpenNote.replace("{period}", periodName),
        callback: () => {
          void this.openPeriod(type, new Date());
        },
      });

      this.trackCommand({
        id: `jump-forward-${type}`,
        name: messages.commandJumpForward.replace("{period}", periodName),
        checkCallback: (checking: boolean) => {
          const date = this.findActivePeriod(type);
          if (!date) return false;
          if (!checking) void this.jumpToAdjacent(type, date, 1);
          return true;
        },
      });

      this.trackCommand({
        id: `jump-backward-${type}`,
        name: messages.commandJumpBackward.replace("{period}", periodName),
        checkCallback: (checking: boolean) => {
          const date = this.findActivePeriod(type);
          if (!date) return false;
          if (!checking) void this.jumpToAdjacent(type, date, -1);
          return true;
        },
      });

      this.trackCommand({
        id: `open-next-${type}`,
        name: messages.commandOpenNext.replace("{period}", periodName),
        checkCallback: (checking: boolean) => {
          const date = this.findActivePeriod(type);
          if (!date) return false;
          if (!checking) void this.openPeriod(type, addPeriods(type, date, 1, this.weekStart()));
          return true;
        },
      });

      this.trackCommand({
        id: `open-previous-${type}`,
        name: messages.commandOpenPrevious.replace("{period}", periodName),
        checkCallback: (checking: boolean) => {
          const date = this.findActivePeriod(type);
          if (!date) return false;
          if (!checking) void this.openPeriod(type, addPeriods(type, date, -1, this.weekStart()));
          return true;
        },
      });
    }

    this.trackCommand({
      id: "switch-calendar-set",
      name: messages.commandSwitchSet,
      callback: () => this.openSetSwitcher(),
    });

    this.trackCommand({
      id: "import-periodic-notes",
      name: messages.commandImport,
      callback: () => {
        void this.openImportDialog();
      },
    });

    this.trackCommand({
      id: "import-daily-notes",
      name: messages.commandImportDaily,
      callback: () => {
        void this.openDailyNotesImport();
      },
    });
  }

  private trackCommand(command: Command): void {
    this.addCommand(command);
    this.registeredCommands.push(command.id);
  }

  private findActivePeriod(type: PeriodType): Date | null {
    const file = this.app.workspace.getActiveFile();
    if (!file) return null;
    return this.pathIndex(type).get(file.path) ?? null;
  }

  private pathIndex(type: PeriodType): Map<string, Date> {
    const cached = this.pathIndexCache.get(type);
    if (cached) return cached;

    const limits: Record<PeriodType, number> = { day: 3700, week: 530, month: 240, quarter: 80, year: 30 };
    const map = new Map<string, Date>();
    const reference = new Date();
    for (let offset = -limits[type]; offset <= limits[type]; offset += 1) {
      const date = addPeriods(type, reference, offset, this.weekStart());
      map.set(this.service.path(type, date), date);
    }
    this.pathIndexCache.set(type, map);
    return map;
  }

  private async jumpToAdjacent(type: PeriodType, date: Date, direction: 1 | -1): Promise<void> {
    for (let step = 1; step <= 520; step += 1) {
      const candidate = addPeriods(type, date, step * direction, this.weekStart());
      if (this.service.exists(type, candidate)) {
        await this.openPeriod(type, candidate);
        return;
      }
    }
    new Notice(
      this.messages().noticeNoAdjacent.replace("{period}", this.messages().periodNames[type])
    );
  }
}

function normalizeSet(raw: {
  id?: string;
  name?: string;
  periods?: Partial<Record<PeriodType, Partial<PeriodConfig>>>;
}): CalendarSet {
  const set = createCalendarSet(raw.id ?? newSetId(), raw.name ?? "Set");
  for (const type of PERIOD_TYPES) {
    const config = raw.periods?.[type];
    if (!config) continue;
    set.periods[type] = {
      enabled: config.enabled ?? true,
      format: config.format || DEFAULT_FORMATS[type],
      folder: config.folder ?? "",
      template: config.template ?? "",
      useQuickAdd: config.useQuickAdd ?? false,
      quickAddChoice: config.quickAddChoice ?? "",
    };
  }
  return set;
}

function migrateSettings(data: Record<string, unknown> | null): CalendarKitSettings {
  if (!data) return JSON.parse(JSON.stringify(DEFAULT_SETTINGS)) as CalendarKitSettings;

  let sets: CalendarSet[];
  if (Array.isArray(data.sets) && data.sets.length > 0) {
    sets = (data.sets as Parameters<typeof normalizeSet>[0][]).map(normalizeSet);
  } else {
    const legacy = data as {
      enabled?: Partial<Record<PeriodType, boolean>>;
      formats?: Partial<Record<PeriodType, string>>;
      folders?: Partial<Record<PeriodType, string>>;
      templates?: Partial<Record<PeriodType, string>>;
      folder?: string;
    };
    const set = createCalendarSet("default", "Default");
    for (const type of PERIOD_TYPES) {
      set.periods[type] = {
        enabled: legacy.enabled?.[type] ?? true,
        format: legacy.formats?.[type] || DEFAULT_FORMATS[type],
        folder: legacy.folders?.[type] ?? legacy.folder ?? "",
        template: legacy.templates?.[type] ?? "",
        useQuickAdd: false,
        quickAddChoice: "",
      };
    }
    sets = [set];
  }

  const activeSet =
    typeof data.activeSet === "string" && sets.some((set) => set.id === data.activeSet)
      ? data.activeSet
      : sets[0].id;

  return {
    ...DEFAULT_SETTINGS,
    ...data,
    sets,
    activeSet,
  } as CalendarKitSettings;
}
