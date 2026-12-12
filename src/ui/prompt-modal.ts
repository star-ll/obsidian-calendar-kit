import { App, Modal, Setting } from "obsidian";

export class TextPromptModal extends Modal {
  private value: string;

  constructor(
    app: App,
    private readonly title: string,
    initial: string,
    private readonly onSubmit: (value: string) => void,
    private readonly confirmLabel = "OK",
    private readonly cancelLabel = "Cancel"
  ) {
    super(app);
    this.value = initial;
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.createEl("h2", { text: this.title });

    const input = contentEl.createEl("input", { type: "text" });
    input.value = this.value;
    input.addClass("ck-prompt-input");
    input.addEventListener("input", () => {
      this.value = input.value;
    });
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") this.submit();
    });
    input.focus();
    input.select();

    new Setting(contentEl)
      .addButton((button) => button.setButtonText(this.cancelLabel).onClick(() => this.close()))
      .addButton((button) =>
        button.setButtonText(this.confirmLabel).setCta().onClick(() => this.submit())
      );
  }

  private submit(): void {
    const value = this.value.trim();
    if (!value) return;
    this.close();
    this.onSubmit(value);
  }
}

export class ConfirmModal extends Modal {
  constructor(
    app: App,
    private readonly title: string,
    private readonly body: string,
    private readonly onConfirm: () => void,
    private readonly confirmLabel = "OK",
    private readonly cancelLabel = "Cancel"
  ) {
    super(app);
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.createEl("h2", { text: this.title });
    contentEl.createEl("p", { text: this.body });

    new Setting(contentEl)
      .addButton((button) => button.setButtonText(this.cancelLabel).onClick(() => this.close()))
      .addButton((button) =>
        button.setButtonText(this.confirmLabel).setCta().onClick(() => {
          this.close();
          this.onConfirm();
        })
      );
  }
}
