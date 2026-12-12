import type { LocalePack } from "../core/locale";
import { enUS } from "./en-US";
import { zhCN } from "./zh-CN";

export const LOCALES: LocalePack[] = [zhCN, enUS];

export function getLocale(id: string): LocalePack {
  return LOCALES.find((locale) => locale.id === id) ?? zhCN;
}
