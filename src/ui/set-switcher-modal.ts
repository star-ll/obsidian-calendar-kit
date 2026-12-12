import { App, SuggestModal } from "obsidian";
import type { CalendarSet } from "../settings";

export class CalendarSetModal extends SuggestModal<CalendarSet> {
  constructor(
    app: App,
    private readonly sets: CalendarSet[],
    private readonly onChoose: (set: CalendarSet) => void
  ) {
    super(app);
    this.setPlaceholder("Calendar set");
  }

  getSuggestions(query: string): CalendarSet[] {
    const normalized = query.toLowerCase();
    return this.sets.filter((set) => set.name.toLowerCase().includes(normalized));
  }

  renderSuggestion(set: CalendarSet, el: HTMLElement): void {
    el.createDiv({ text: set.name });
  }

  onChooseSuggestion(set: CalendarSet): void {
    this.onChoose(set);
  }
}
