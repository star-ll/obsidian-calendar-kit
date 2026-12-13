# Calendar Kit

**One calendar engine, many regional calendars. · 一套日历引擎，多种区域日历。**

Calendar and periodic notes for Obsidian with regional calendars. Calendar Kit treats public holidays, lunar dates, week start, and interface language as first-class data. It ships with China (简体中文) and the United States (English); the locale-pack architecture leaves room for more regions.

Calendar Kit 是一个独立维护的 Obsidian 日历与周期笔记插件，把「区域日历」做成一等能力：法定节假日、农历、每周起始日和界面语言都由同一个区域包提供。目前内置中国（简体中文）和美国（English），底层是 `LocalePack` 架构，可继续增加其他区域。

## Regional calendars

One regional pack bundles the interface language, week start, public holidays, and calendar annotations — a regional calendar is more than a translation.

| Region | Language | Week starts | Public holidays | Calendar annotations |
|---|---|---|---|---|
| China | 简体中文 | Monday | Statutory holidays + make-up workdays (调休) | Lunar dates, solar terms, traditional festivals |
| United States | English | Sunday | US federal holidays, with observed dates | — |

`LocalePack` is the extension point: adding a region does not touch the calendar or note engine.

一个区域包同时决定界面语言、每周起始日、法定节假日和日历标注，而不只是翻译。中国包包含农历、节气、传统节日、法定节假日和调休；美国包包含联邦假日及周末顺延。新增区域只需实现 `LocalePack`，不需要改日历或笔记引擎。

## Screenshots

| China · 简体中文 | United States · English |
|:---:|:---:|
| <img src="demo/calendar-zh.png" width="360" alt="China calendar with Spring Festival, make-up workdays, lunar dates, and solar terms"> | <img src="demo/calendar-en.png" width="360" alt="US calendar with federal holidays and observed dates"> |

Year view — 12 months with holidays and solar terms highlighted:

<img src="demo/calendar-year.png" width="560" alt="Year view with 12 months, holidays, and solar terms">

## Features

- **Month and year views** — a full month grid and a 12-month overview; quarter buttons open quarterly notes.  
  **月视图与年视图**：完整月历和 12 个月概览，季度按钮打开季度笔记。
- **Sidebar calendar** — previous/next month, jump to today, and optional ISO week numbers.  
  **侧边栏日历**：上/下月、回到今天，可切换 ISO 周数。
- **Word-count and open-task dots** — each dot is N words; a hollow dot means unfinished tasks.  
  **字数点与未完成任务点**：每个点代表 N 个字，空心点表示还有未完成任务。
- **Click to create or open** — a day opens the daily note, a week number opens the weekly note, the month title opens the monthly note; Cmd/Ctrl-click opens in a split.  
  **点击创建或打开**：日期打开日记，周数打开周记，月标题打开月记；Cmd/Ctrl 点击在新分屏打开。
- **Confirm before creating** and **hover preview** of existing notes.  
  **创建前确认**，已有笔记支持**悬停预览**。
- **Calendar sets** — multiple named configurations (work, personal, journal…), switch from the command palette.  
  **日历集**：多套命名配置（工作、个人、日记……），可从命令面板切换。
- **Five periodicities** — daily, weekly, monthly, quarterly, yearly; each has its own folder, file name, template, and enable switch.  
  **五种周期**：日、周、月、季、年，各自独立设置目录、文件名、模板和启用开关。
- **Open at startup and jump commands** — open a periodic note or the calendar on launch; jump to the nearest note, or move to the previous/next period.  
  **启动时打开与跳转命令**：启动时打开指定周期笔记或日历；跳到最近的笔记，或移动到上/下个周期。
- **Any week start** — follow the region, or choose any of the seven weekdays.  
  **每周起始日**：跟随区域，或七选一。
- **Region & language** — switch between China and the United States; UI, week start, holidays, and annotations follow.  
  **区域与语言**：在中国和美国之间切换，界面语言、每周起始、节假日、标注一起变化。
- **China calendar** — lunar dates, solar terms, traditional festivals, statutory holidays, and make-up workdays (休/班).  
  **中国日历**：农历、节气、传统节日、法定节假日和调休（休/班）。
- **US calendar** — federal holidays with weekend observed dates.  
  **美国日历**：联邦假日，支持周末顺延（observed）。
- **Templates and template tags** — dates, time, relative days, weekdays, week numbers, lunar dates, solar terms, and holidays.  
  **模板与模板标签**：日期、时间、相对日、星期、周数、农历、节气、节假日。
- **Import and QuickAdd** — copy a Periodic Notes or Daily Notes setup without moving notes; create notes through a QuickAdd choice with `filename`, `chineseYear`, `chineseMonth`, `chineseDay`, `solarTerm`, `festivals`, `lunar`, `dateStr`, `start`, `end`, `prevStart`, `prevEnd`.  
  **导入与 QuickAdd**：从 Periodic Notes / Daily Notes 复制设置且不移动笔记；通过 QuickAdd choice 创建笔记，支持上述变量。
- **Fits narrow sidebars** — optional auto-scale, and no Node.js APIs, so the same code runs on desktop and mobile.  
  **窄侧栏自适应**：可选自动缩放；不依赖 Node.js API，桌面端和移动端共用同一套代码。

## Install

From Obsidian: open **Settings → Community plugins → Browse**, search for **Calendar Kit**, then select **Install** and **Enable**.

Manual installation:

1. Download the latest release (`main.js`, `manifest.json`, `styles.css`).
2. Put them in `<vault>/.obsidian/plugins/calendar-kit/`.
3. Reload Obsidian, then enable **Calendar Kit** in Settings → Community plugins.
4. Click the calendar icon in the ribbon.

## Usage

- Click a day → open or create the daily note.
- Click a week number → open or create the weekly note.
- Click the month title → open or create the monthly note.
- Use the command palette for “Open calendar” and “Open … note for today”.

## Template variables

| Variable | Example | Notes |
|---|---|---|
| `{{title}}` | `2026-02-17` | The note's file name |
| `{{date}}` | `2026-02-17` | Start of the period |
| `{{date:YYYY年M月D日}}` | `2026年2月17日` | Formatted date |
| `{{time}}` / `{{time:HH:mm}}` | `09:05` | Current time |
| `{{yesterday}}` / `{{tomorrow}}` | `2026-02-16` / `2026-02-18` | Relative days |
| `{{monday:YYYY-MM-DD}}` | `2026-02-16` | A weekday in the current week |
| `{{period}}` | `2026年2月17日` | Localized period title |
| `{{start}}` / `{{end}}` | `2026-02-16` / `2026-02-22` | Period boundaries |
| `{{prev}}` / `{{next}}` | `2026-02-10` / `2026-02-24` | Neighboring periods |
| `{{weekday}}` | `周二` | Localized weekday |
| `{{year}}` `{{month}}` `{{day}}` `{{quarter}}` `{{isoWeek}}` | `2026` `2` `17` `1` `8` | Numbers |
| `{{lunar}}` | `正月` | Lunar date (China) |
| `{{solarTerm}}` | `雨水` | Solar term (China) |
| `{{holiday}}` | `春节` | Holiday name |
| `{{workday}}` | `1` | `1` on a make-up workday |

## Settings

- **Region & language** — China (简体中文) or United States (English)
- **Week starts on** — follow region, or any of the seven weekdays
- **Open at startup** — nothing, the calendar, or a specific periodic note
- **Calendar view** — week numbers, words per dot, confirm before creating, hover preview, compact layout, dim past days, scale to fit
- **Calendar sets** — create, duplicate, rename, delete, and switch configurations
- **Per period** — enable switch, notes folder, file name format, template path, QuickAdd choice
- **Calendar annotations** — lunar/festivals, solar terms, public holidays, observed dates

File name tokens: `YYYY YY MMMM MMM MM M DD D dddd ddd d Q ww WW W GGGG gggg`. Wrap literal text in `[brackets]`, e.g. `GGGG-[W]ww`.

## Import from Periodic Notes

Run **Import settings from Periodic Notes…** from the command palette or Settings → Calendar Kit → Import.

Calendar Kit reads `.obsidian/plugins/periodic-notes/data.json`, shows a preview of every period (folder, file name, whether today's note already exists), and only writes its own settings. **No notes are moved or modified.**

For the core Daily Notes plugin, use **Import settings from Daily Notes…** — it copies the daily folder, format, and template.

## Data and licences

- Lunar dates and solar terms: [lunar-javascript](https://github.com/6tail/lunar-javascript) (MIT)
- Chinese holidays and make-up workdays: [NateScarlet/holiday-cn](https://github.com/NateScarlet/holiday-cn) (MIT)
- Calendar Kit: MIT

Holiday data currently covers 2025–2026. Update it with:

```bash
npm run holidays          # current + next year
npm run holidays -- 2027  # specific year
```

## Known limitations

- Chinese holiday data covers 2025–2026 and must be refreshed each year.
- US federal holidays only; state holidays are out of scope.
- Timeline complication and CSS-variable compatibility (theme overrides) are planned for a later phase.
- Mobile is not tested yet.

## Development

```bash
npm install --cache ./.npm-cache
npm run dev     # esbuild watch
npm run test    # period math, file names, lunar, holidays, migration
npm run build   # type-check + production bundle
```

Source layout:

```
src/core/      period math, file names, locales, templates, import
src/locales/   zh-CN and en-US packs + holiday data
src/i18n/      interface strings
src/ui/        calendar view, settings, import modal
```
