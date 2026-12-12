import { App, Modal, Setting, TFile } from "obsidian";
import type CalendarKitPlugin from "../main";
import { planImport, previewPath, type ImportPlan, type PeriodicNotesData } from "../core/migrate";

export class ImportModal extends Modal {
  private plan: ImportPlan | null = null;
  private index = 0;
  private tableEl: HTMLElement | null = null;

  constructor(
    app: App,
    private readonly plugin: CalendarKitPlugin,
    private readonly data: PeriodicNotesData | null
  ) {
    super(app);
  }

  onOpen(): void {
    this.render();
  }

  private render(): void {
    const { contentEl } = this;
    contentEl.empty();
    const messages = this.plugin.messages();
    const m = messages.importModal;
    contentEl.createEl("h2", { text: m.title });

    if (!this.data) {
      contentEl.createEl("p", { text: m.noPeriodicNotes });
      new Setting(contentEl).addButton((button) =>
        button.setButtonText(m.cancel).onClick(() => this.close())
      );
      return;
    }

    this.plan = planImport(this.data, this.index);
    if (!this.plan) {
      contentEl.createEl("p", { text: m.nothing });
      new Setting(contentEl).addButton((button) =>
        button.setButtonText(m.cancel).onClick(() => this.close())
      );
      return;
    }

    if (this.plan.sets.length > 1) {
      new Setting(contentEl)
        .setName(m.sourceSet)
        .addDropdown((dropdown) => {
          this.plan?.sets.forEach((label, index) => {
            dropdown.addOption(String(index), label);
          });
          dropdown.setValue(String(this.index)).onChange((value) => {
            this.index = Number(value);
            this.plan = this.data ? planImport(this.data, this.index) : null;
            this.renderTable(messages.settings.folderName, messages.settings.fileNameName);
          });
        });
    }

    this.tableEl = contentEl.createDiv({ cls: "ck-import-preview" });
    this.renderTable(messages.settings.folderName, messages.settings.fileNameName);

    new Setting(contentEl)
      .addButton((button) => button.setButtonText(m.cancel).onClick(() => this.close()))
      .addButton((button) =>
        button.setButtonText(m.apply).setCta().onClick(async () => {
          if (!this.plan) return;
          await this.plugin.applyImport(this.plan.settings);
          this.close();
        })
      );
  }

  private renderTable(folderLabel: string, fileNameLabel: string): void {
    if (!this.tableEl || !this.plan) return;
    this.tableEl.empty();

    const messages = this.plugin.messages();
    const m = messages.importModal;
    const locale = this.plugin.locale();
    const weekStart = this.plugin.weekStart();
    const today = new Date();

    const table = this.tableEl.createEl("table");
    const head = table.createEl("thead").createEl("tr");
    for (const label of [m.period, folderLabel, fileNameLabel, m.existingNotes]) {
      head.createEl("th", { text: label });
    }

    const body = table.createEl("tbody");
    let found = 0;
    for (const row of this.plan.rows) {
      const path = previewPath(row, locale, weekStart, today);
      const exists = this.app.vault.getAbstractFileByPath(path) instanceof TFile;
      if (exists) found += 1;

      const tr = body.createEl("tr");
      tr.createEl("td", { text: messages.periodNames[row.type] });
      tr.createEl("td", { text: row.folder || "/" });
      tr.createEl("td", { text: row.format });
      tr.createEl("td", { text: exists ? path : `${path} —` });
    }

    this.tableEl.createEl("p", { text: m.summary.replace("{count}", String(found)) });
  }
}
