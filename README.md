# Calendar Kit

**One calendar engine, many regional calendars.**

Calendar Kit is an independent calendar and periodic notes plugin for Obsidian. It treats regional calendars — public holidays, lunar dates, week start — as first-class data instead of an afterthought.

Current status: `0.4.1`, submitted for community review.

## Screenshots

China · 简体中文 (Spring Festival, make-up workdays, lunar dates, solar terms):

![Chinese calendar](demo/calendar-zh.png)

United States · English (US federal holidays with observed dates):

![English calendar](demo/calendar-en.png)

Year view (12 months, holidays and solar terms highlighted):

![Year view](demo/calendar-year.png)

## Regional calendars

A regional calendar is more than a translation. One pack bundles the interface language, week start, public holidays, and calendar annotations.

| Region | Language | Week starts | Public holidays | Calendar annotations |
|---|---|---|---|---|
| China | 简体中文 | Monday | Statutory holidays + make-up workdays (调休) | Lunar dates, solar terms, traditional festivals |
| United States | English | Sunday | US federal holidays, with observed dates | — |

The architecture is a `LocalePack` interface, so more regions can be added without touching the calendar or the note engine.

## Features

- **Month and year views**: switch between a full month grid and a 12-month overview; quarter buttons open quarterly notes
- **Month calendar** in the sidebar: previous/next month, jump to today, ISO week numbers (toggleable)
- **Word-count dots and open-task dots**: each dot represents N words, a hollow dot means unfinished tasks
- **Click to create or open**: a day opens the daily note, a week number opens the weekly note, the month title opens the monthly note; Cmd/Ctrl-click opens in a split
- **Confirm before creating** and **hover preview** of existing notes
- **Calendar sets**: multiple named configurations (work, personal, journal…), switch from the command palette
- **Five periodicities**: daily, weekly, monthly, quarterly, yearly — each with its own folder, file name, template, and enable switch
- **Open at startup**: choose a periodic note or the calendar view
- **Jump commands**: jump forward/backward to the closest note, or open the next/previous note
- **Template tags** for dates, time, relative days, weekdays, lunar dates, solar terms, and holidays
- **Region & language** setting: switch between China and United States, and the UI, week start, holidays, and annotations follow
- **Week can start on any day** (or follow the region)
- **Import from Periodic Notes or Daily Notes**: copy an existing setup without moving any notes
- **QuickAdd integration**: create notes through a QuickAdd choice, with `filename`, `chineseYear`, `chineseMonth`, `chineseDay`, `solarTerm`, `festivals`, `lunar`, `dateStr`, `start`, `end`, `prevStart`, `prevEnd`
- **Scale to fit** for narrow sidebars
- **Mobile-friendly code**: no Node.js APIs

## Install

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
- Submitted for community review; manual installation is available below until it is approved.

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

## 中文说明

Calendar Kit 是一个独立维护的 Obsidian 日历 / 周期笔记插件，把「区域日历」做成一等能力。

- **区域与语言**：中国（简体中文）、美国（English）。切换后界面语言、每周起始、节假日、农历标注一起变化。
- **周期笔记**：日 / 周 / 月 / 季 / 年，每个周期可单独设置目录、文件名和模板。
- **中国日历**：农历、节气、传统节日、法定节假日、调休（“休 / 班”）。
- **美国日历**：联邦假日，支持周末顺延（observed）。
- **从 Periodic Notes 迁移**：读取其设置并预览，只写自己的配置，不移动任何笔记。

安装：把 `main.js`、`manifest.json`、`styles.css` 放到 `<vault>/.obsidian/plugins/calendar-kit/`，重载后在第三方插件中启用。
