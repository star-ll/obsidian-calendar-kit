import { dayInfo } from "../src/core/locale";
import { addDays, isSameDay, isoWeekParts, startOfWeek } from "../src/core/period";
import { enUS } from "../src/locales/en-US";
import { zhCN } from "../src/locales/zh-CN";

const params = new URLSearchParams(location.search);
const locale = params.get("locale") === "en" ? enUS : zhCN;
const weekStart = locale.weekStart;
const viewMode = params.get("view") === "year" ? "year" : "month";
const monthParam = params.get("month") ?? "2026-12";
const [cursorYear, cursorMonth] = monthParam.split("-").map(Number);
const cursor = new Date(cursorYear, cursorMonth - 1, 1);
const todayParam = params.get("today") ?? "2026-12-12";
const [todayYear, todayMonth, todayDay] = todayParam.split("-").map(Number);
const today = new Date(todayYear, todayMonth - 1, todayDay);
const app = document.getElementById("app")!;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}

function header(titleText: string): HTMLElement {
  const headerEl = el("div", "ck-header");
  headerEl.append(el("button", "ck-nav", "‹"));
  headerEl.append(el("div", "ck-title", titleText));
  headerEl.append(el("button", "ck-nav", "›"));
  return headerEl;
}

function toolbar(): HTMLElement {
  const bar = el("div", "ck-toolbar");
  if (viewMode === "year") {
    for (let quarter = 1; quarter <= 4; quarter += 1) bar.append(el("button", "ck-chip", `Q${quarter}`));
    bar.append(el("button", "ck-chip", locale.messages.monthView));
  } else {
    bar.append(el("button", "ck-chip", `Q${Math.floor(cursor.getMonth() / 3) + 1}`));
    bar.append(el("button", "ck-chip", locale.messages.yearView));
  }
  bar.append(el("button", "ck-chip", locale.messages.today));
  return bar;
}

function renderMonth(): void {
  app.innerHTML = "";
  app.className = "calendar-kit";
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const first = new Date(year, month, 1);
  const gridStart = startOfWeek(first, weekStart);
  const dottedDays = new Set([1, 3, 8, 12, 17, 21, 25]);

  app.append(header(locale.monthTitle(first)), toolbar());

  const grid = el("div", "ck-grid has-week-numbers");
  grid.append(el("div", "ck-week-head", "#"));
  for (let index = 0; index < 7; index += 1) {
    grid.append(el("div", "ck-weekday", locale.weekdayNamesShort[(weekStart + index) % 7]));
  }

  for (let row = 0; row < 6; row += 1) {
    const weekStartDate = addDays(gridStart, row * 7);
    grid.append(el("div", "ck-week-number", String(isoWeekParts(weekStartDate).week)));

    for (let column = 0; column < 7; column += 1) {
      const date = addDays(weekStartDate, column);
      const cell = el("div", "ck-cell");
      if (date.getMonth() !== month) cell.classList.add("is-outside");
      if (isSameDay(date, today)) cell.classList.add("is-today");
      cell.append(el("div", "ck-day", String(date.getDate())));

      const info = dayInfo(locale.details(date, { observed: true }), locale.messages.workdayBadge);
      if (info) {
        const label = el("div", `ck-info is-${info.kind}`, info.text);
        if (info.title) label.title = info.title;
        cell.append(label);
      }

      if (dottedDays.has(date.getDate()) && date.getMonth() === month) {
        const dots = el("div", "ck-dots");
        dots.append(el("div", "ck-dot"), el("div", "ck-dot"), el("div", "ck-dot is-open"));
        cell.append(dots);
      }

      grid.append(cell);
    }
  }

  app.append(grid);
}

function renderYear(): void {
  app.innerHTML = "";
  app.className = "calendar-kit";
  const year = cursor.getFullYear();
  app.append(header(locale.yearTitle(cursor)), toolbar());

  const grid = el("div", "ck-year-grid");
  for (let month = 0; month < 12; month += 1) {
    const first = new Date(year, month, 1);
    const card = el("div", "ck-year-month");
    card.append(el("div", "ck-year-month-title", locale.monthTitle(first)));

    const mini = el("div", "ck-mini-grid");
    const offset = (first.getDay() - weekStart + 7) % 7;
    for (let blank = 0; blank < offset; blank += 1) mini.append(el("div", "ck-mini-cell is-empty"));

    const days = new Date(year, month + 1, 0).getDate();
    for (let day = 1; day <= days; day += 1) {
      const date = new Date(year, month, day);
      const cell = el("div", "ck-mini-cell", String(day));
      if (isSameDay(date, today)) cell.classList.add("is-today");
      const info = dayInfo(locale.details(date, { observed: true }), locale.messages.workdayBadge);
      if (info) {
        if (info.kind === "holiday" || info.kind === "workday") cell.classList.add("is-holiday");
        else if (info.kind === "solar-term") cell.classList.add("is-term");
        else if (info.kind === "festival") cell.classList.add("is-festival");
        if (info.title) cell.title = info.title;
      }
      mini.append(cell);
    }
    card.append(mini);
    grid.append(card);
  }

  app.append(grid);
}

if (viewMode === "year") renderYear();
else renderMonth();
