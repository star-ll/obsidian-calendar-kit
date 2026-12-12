#!/usr/bin/env node
/**
 * Update the bundled Chinese holiday dataset from NateScarlet/holiday-cn (MIT).
 *
 * Usage:
 *   npm run holidays            # current year + next year
 *   npm run holidays -- 2027    # specific years
 */
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const DATA_FILE = fileURLToPath(new URL("../src/locales/data/zh-CN-holidays.json", import.meta.url));
const SOURCE = "https://raw.githubusercontent.com/NateScarlet/holiday-cn/master";

const requested = process.argv.slice(2).map(Number).filter((year) => Number.isInteger(year));
const now = new Date();
const years = requested.length > 0 ? requested : [now.getFullYear(), now.getFullYear() + 1];

const merged = { years: {} };
try {
  const existing = JSON.parse(await readFile(DATA_FILE, "utf8"));
  if (existing && typeof existing.years === "object") Object.assign(merged.years, existing.years);
} catch {
  // First run: no existing file.
}

let failures = 0;
for (const year of years) {
  try {
    const response = await fetch(`${SOURCE}/${year}.json`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const payload = await response.json();
    if (!Array.isArray(payload.days)) throw new Error("missing days array");

    const days = payload.days
      .map((day) => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(String(day.date))) throw new Error(`bad date: ${day.date}`);
        if (!day.date.startsWith(String(year))) throw new Error(`date outside ${year}: ${day.date}`);
        if (typeof day.name !== "string" || day.name.length === 0) throw new Error(`bad name: ${day.date}`);
        if (typeof day.isOffDay !== "boolean") throw new Error(`bad isOffDay: ${day.date}`);
        return { name: day.name, date: day.date, isOffDay: day.isOffDay };
      })
      .sort((a, b) => a.date.localeCompare(b.date));

    merged.years[String(year)] = days;
    console.log(`${year}: ${days.length} days`);
  } catch (error) {
    failures += 1;
    console.error(`${year}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

const sorted = { years: {} };
for (const year of Object.keys(merged.years).sort()) sorted.years[year] = merged.years[year];
await writeFile(DATA_FILE, `${JSON.stringify(sorted, null, 2)}\n`, "utf8");
console.log(`wrote ${DATA_FILE}`);

if (failures > 0) process.exitCode = 1;
