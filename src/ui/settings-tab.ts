import { App, PluginSettingTab, Setting } from "obsidian";
import { DEFAULT_FORMATS } from "../core/naming";
import { LOCALES } from "../locales";
import type CalendarKitPlugin from "../main";
import {
  createCalendarSet,
  getActiveSet,
  newSetId,
  type CalendarSet,
} from "../settings";
import { PERIOD_TYPES, type PeriodType, type WeekStartSetting } from "../types";
import { ConfirmModal, TextPromptModal } from "./prompt-modal";

const WEEK_START_OPTIONS: Exclude<WeekStartSetting, "locale">[] = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
];

export class CalendarKitSettingTab extends PluginSettingTab {
  constructor(app: App, private readonly plugin: CalendarKitPlugin) {
    super(app, plugin);
  }

  display(): void {
    this.renderSettings();
  }

  private renderSettings(): void {
    const { containerEl } = this;
    containerEl.empty();

    const settings = this.plugin.settings;
    const locale = this.plugin.locale();
    const messages = locale.messages;
    const s = messages.settings;
    const activeSet = getActiveSet(settings);

    new Setting(containerEl).setName(s.setsHeading).setHeading();

    new Setting(containerEl)
      .setName(s.setName)
      .addDropdown((dropdown) => {
        for (const set of settings.sets) dropdown.addOption(set.id, set.name);
        dropdown.setValue(activeSet.id).onChange((value) => {
          this.plugin.switchCalendarSet(value);
          this.renderSettings();
        });
      });

    new Setting(containerEl)
      .addButton((button) =>
        button.setButtonText(s.newSet).onClick(() => {
          const set = createCalendarSet(newSetId(), `${s.newSet} ${settings.sets.length + 1}`);
          settings.sets = [...settings.sets, set];
          settings.activeSet = set.id;
          void this.plugin.saveSettings();
          this.renderSettings();
        })
      )
      .addButton((button) =>
        button.setButtonText(s.duplicateSet).onClick(() => {
          const copy = JSON.parse(JSON.stringify(activeSet)) as CalendarSet;
          copy.id = newSetId();
          copy.name = `${activeSet.name} (copy)`;
          settings.sets = [...settings.sets, copy];
          settings.activeSet = copy.id;
          void this.plugin.saveSettings();
          this.renderSettings();
        })
      )
      .addButton((button) =>
        button.setButtonText(s.renameSet).onClick(() => {
          new TextPromptModal(
            this.app,
            s.setNamePrompt,
            activeSet.name,
            (name) => {
              const target = settings.sets.find((set) => set.id === activeSet.id);
              if (!target) return;
              target.name = name;
              void this.plugin.saveSettings();
              this.renderSettings();
            },
            s.create,
            s.cancel
          ).open();
        })
      )
      .addButton((button) =>
        button.setButtonText(s.deleteSet).onClick(() => {
          if (settings.sets.length <= 1) return;
          new ConfirmModal(
            this.app,
            s.deleteSet,
            s.deleteSetConfirm,
            () => {
              settings.sets = settings.sets.filter((set) => set.id !== activeSet.id);
              settings.activeSet = settings.sets[0].id;
              void this.plugin.saveSettings();
              this.renderSettings();
            },
            s.deleteSet,
            s.cancel
          ).open();
        })
      );

    new Setting(containerEl)
      .setName(s.regionName)
      .setDesc(s.regionDesc)
      .addDropdown((dropdown) => {
        for (const pack of LOCALES) dropdown.addOption(pack.id, pack.name);
        dropdown.setValue(settings.locale).onChange(async (value) => {
          settings.locale = value;
          await this.plugin.saveSettings();
          this.renderSettings();
        });
      });

    new Setting(containerEl)
      .setName(s.weekStartName)
      .addDropdown((dropdown) => {
        dropdown.addOption("locale", s.weekStartLocale);
        for (const day of WEEK_START_OPTIONS) {
          dropdown.addOption(day, locale.weekdayNames[WEEK_START_OPTIONS.indexOf(day)]);
        }
        dropdown.setValue(settings.weekStart).onChange(async (value) => {
          settings.weekStart = value as WeekStartSetting;
          await this.plugin.saveSettings();
        });
      });

    new Setting(containerEl)
      .setName(s.startupNoteName)
      .setDesc(s.startupNoteDesc)
      .addDropdown((dropdown) => {
        dropdown.addOption("none", s.startupNone);
        for (const type of PERIOD_TYPES) dropdown.addOption(type, messages.periodNames[type]);
        dropdown.setValue(settings.startupNote).onChange(async (value) => {
          settings.startupNote = value as PeriodType | "none";
          await this.plugin.saveSettings();
        });
      });

    new Setting(containerEl).setName(s.openOnStartup).addToggle((toggle) =>
      toggle.setValue(settings.openOnStartup).onChange(async (value) => {
        settings.openOnStartup = value;
        await this.plugin.saveSettings();
      })
    );

    new Setting(containerEl).setName(s.calendarHeading).setHeading();

    new Setting(containerEl).setName(s.showWeekNumber).addToggle((toggle) =>
      toggle.setValue(settings.showWeekNumber).onChange(async (value) => {
        settings.showWeekNumber = value;
        await this.plugin.saveSettings();
      })
    );

    new Setting(containerEl)
      .setName(s.wordsPerDotName)
      .setDesc(s.wordsPerDotDesc)
      .addText((text) => {
        text.inputEl.type = "number";
        text.setValue(String(settings.wordsPerDot)).onChange(async (value) => {
          const parsed = Number(value);
          settings.wordsPerDot = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
          await this.plugin.saveSettings();
        });
      });

    new Setting(containerEl).setName(s.confirmBeforeCreate).addToggle((toggle) =>
      toggle.setValue(settings.confirmBeforeCreate).onChange(async (value) => {
        settings.confirmBeforeCreate = value;
        await this.plugin.saveSettings();
      })
    );

    new Setting(containerEl).setName(s.showHoverPreview).addToggle((toggle) =>
      toggle.setValue(settings.showHoverPreview).onChange(async (value) => {
        settings.showHoverPreview = value;
        await this.plugin.saveSettings();
      })
    );

    new Setting(containerEl).setName(s.compactLayout).addToggle((toggle) =>
      toggle.setValue(settings.compactLayout).onChange(async (value) => {
        settings.compactLayout = value;
        await this.plugin.saveSettings();
      })
    );

    new Setting(containerEl).setName(s.dimPastDays).addToggle((toggle) =>
      toggle.setValue(settings.dimPastDays).onChange(async (value) => {
        settings.dimPastDays = value;
        await this.plugin.saveSettings();
      })
    );

    new Setting(containerEl).setName(s.autoScale).addToggle((toggle) =>
      toggle.setValue(settings.autoScale).onChange(async (value) => {
        settings.autoScale = value;
        await this.plugin.saveSettings();
      })
    );

    for (const type of PERIOD_TYPES) {
      const config = activeSet.periods[type];
      new Setting(containerEl).setName(messages.periodNames[type]).setHeading();

      new Setting(containerEl).setName(s.enablePeriod).addToggle((toggle) =>
        toggle.setValue(config.enabled).onChange(async (value) => {
          config.enabled = value;
          await this.plugin.saveSettings();
        })
      );

      new Setting(containerEl)
        .setName(s.folderName)
        .setDesc(s.folderDesc)
        .addText((text) =>
          text
            .setPlaceholder("Calendar")
            .setValue(config.folder)
            .onChange(async (value) => {
              config.folder = value;
              await this.plugin.saveSettings();
            })
        );

      new Setting(containerEl)
        .setName(s.fileNameName)
        .setDesc(s.fileNameDesc)
        .addText((text) =>
          text
            .setPlaceholder(DEFAULT_FORMATS[type])
            .setValue(config.format)
            .onChange(async (value) => {
              config.format = value;
              await this.plugin.saveSettings();
            })
        );

      new Setting(containerEl)
        .setName(s.templateName)
        .setDesc(s.templateDesc)
        .addText((text) =>
          text
            .setPlaceholder(`Templates/${messages.periodNames[type]}.md`)
            .setValue(config.template)
            .onChange(async (value) => {
              config.template = value;
              await this.plugin.saveSettings();
            })
        );

      new Setting(containerEl).setName(s.useQuickAdd).addToggle((toggle) =>
        toggle.setValue(config.useQuickAdd).onChange(async (value) => {
          config.useQuickAdd = value;
          await this.plugin.saveSettings();
        })
      );

      new Setting(containerEl)
        .setName(s.quickAddChoice)
        .setDesc(s.quickAddChoiceDesc)
        .addText((text) =>
          text
            .setValue(config.quickAddChoice)
            .onChange(async (value) => {
              config.quickAddChoice = value;
              await this.plugin.saveSettings();
            })
        );
    }

    new Setting(containerEl).setName(s.annotationsHeading).setHeading();

    new Setting(containerEl).setName(s.showLunar).addToggle((toggle) =>
      toggle.setValue(settings.showLunar).onChange(async (value) => {
        settings.showLunar = value;
        await this.plugin.saveSettings();
      })
    );

    new Setting(containerEl).setName(s.showSolarTerms).addToggle((toggle) =>
      toggle.setValue(settings.showSolarTerms).onChange(async (value) => {
        settings.showSolarTerms = value;
        await this.plugin.saveSettings();
      })
    );

    new Setting(containerEl).setName(s.showHolidays).addToggle((toggle) =>
      toggle.setValue(settings.showHolidays).onChange(async (value) => {
        settings.showHolidays = value;
        await this.plugin.saveSettings();
      })
    );

    new Setting(containerEl)
      .setName(s.showObservedName)
      .setDesc(s.showObservedDesc)
      .addToggle((toggle) =>
        toggle.setValue(settings.showObserved).onChange(async (value) => {
          settings.showObserved = value;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl).setName(s.importHeading).setHeading();

    new Setting(containerEl)
      .setDesc(s.importDesc)
      .addButton((button) =>
        button.setButtonText(s.importButton).onClick(() => {
          void this.plugin.openImportDialog();
        })
      )
      .addButton((button) =>
        button.setButtonText(s.importDailyButton).onClick(() => {
          void this.plugin.openDailyNotesImport();
        })
      );
  }
}
