export type PeriodType = "day" | "week" | "month" | "quarter" | "year";

export type WeekStartSetting =
  | "locale"
  | "sunday"
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday"
  | "saturday";

export const PERIOD_TYPES: PeriodType[] = ["day", "week", "month", "quarter", "year"];

export const PERIOD_LABELS: Record<PeriodType, string> = {
  day: "Daily",
  week: "Weekly",
  month: "Monthly",
  quarter: "Quarterly",
  year: "Yearly",
};

export type DayInfoKind = "holiday" | "workday" | "solar-term" | "festival" | "lunar";

export interface DayInfo {
  text: string;
  kind: DayInfoKind;
  title?: string;
}

export interface DayDetails {
  lunar?: string;
  solarTerm?: string;
  festival?: string;
  holiday?: string;
  holidayShort?: string;
  holidayTitle?: string;
  workday?: boolean;
}
