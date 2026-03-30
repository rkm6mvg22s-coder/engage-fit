import { format } from "date-fns";
import { zhCN } from "date-fns/locale";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function toNumber(value: number | string | null | undefined): number {
  if (typeof value === "number") {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isNaN(parsed) ? 0 : parsed;
  }

  return 0;
}

export function roundToInt(value: number) {
  return Math.round(value);
}

export function roundToSingle(value: number) {
  return Math.round(value * 10) / 10;
}

export function formatDateLabel(value: string | Date, pattern = "M月d日 EEEE") {
  return format(new Date(value), pattern, { locale: zhCN });
}

export function formatShortDate(value: string | Date) {
  return format(new Date(value), "yyyy-MM-dd");
}

export function formatTime(value: string | Date) {
  return format(new Date(value), "HH:mm");
}

export function formatDateTimeInput(value: string | Date) {
  return format(new Date(value), "yyyy-MM-dd'T'HH:mm");
}

export function todayInputValue() {
  return format(new Date(), "yyyy-MM-dd");
}

export function nowDateTimeInputValue() {
  return format(new Date(), "yyyy-MM-dd'T'HH:mm");
}

export function getDayRange(dateInput: string) {
  const start = new Date(`${dateInput}T00:00:00`);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);

  return {
    startIso: start.toISOString(),
    endIso: end.toISOString()
  };
}

export function getPreviousDate(dateInput: string) {
  const date = new Date(`${dateInput}T00:00:00`);
  date.setDate(date.getDate() - 1);
  return format(date, "yyyy-MM-dd");
}

export function shiftDateKeepingTime(
  sourceIso: string,
  targetDateInput: string
) {
  const source = new Date(sourceIso);
  const target = new Date(`${targetDateInput}T00:00:00`);

  target.setHours(source.getHours(), source.getMinutes(), 0, 0);
  return target.toISOString();
}

export function formatKg(value: number | null | undefined) {
  if (value == null) {
    return "--";
  }

  return `${roundToSingle(value)} kg`;
}

export function formatCalories(value: number | null | undefined) {
  if (value == null) {
    return "--";
  }

  return `${roundToInt(value)} kcal`;
}

export function sleep(ms: number) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}
