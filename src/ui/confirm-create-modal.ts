import { App, Modal, Setting } from "obsidian";
import type CalendarKitPlugin from "../main";
import type { PeriodType } from "../types";

export class ConfirmCreateModal extends Modal {
  constructor(
    app: App,
    private readonly plugin: CalendarKitPlugin,
    private readonly type: PeriodType,
    private readonly date: Date,
    private readonly newSplit = false
  ) {
    super(app);
  }

  onOpen(): void {
    const messages = this.plugin.messages();
    const { contentEl } = this;
    contentEl.createEl("h2", { text: messages.confirmCreateTitle });

    const path = this.plugin.service.path(this.type, this.date);
    contentEl.createEl("p", { text: messages.confirmCreateBody.replace("{path}", path) });

    new Setting(contentEl)
      .addButton((button) => button.setButtonText(messages.cancelCreate).onClick(() => this.close()))
      .addButton((button) =>
        button.setButtonText(messages.createNote).setCta().onClick(async () => {
          this.close();
          await this.plugin.openPeriod(this.type, this.date, { newSplit: this.newSplit });
        })
      );
  }
}
