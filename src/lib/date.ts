// Small date helpers (local time). Week starts on Monday.
import { dictionaries, type Lang } from "./i18n/dictionaries";

export function addDays(date: Date, days: number) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

export function startOfDay(date: Date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function startOfWeek(date: Date) {
  const d = startOfDay(date);
  const day = (d.getDay() + 6) % 7; // Mon=0 … Sun=6
  return addDays(d, -day);
}

export function isSameDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/** YYYY-MM-DD in local time. */
export function toYMD(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Parses YYYY-MM-DD as a local date; falls back to today. */
export function parseYMD(value: string | undefined | null) {
  if (value && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split("-").map(Number);
    return new Date(y, m - 1, d);
  }
  return startOfDay(new Date());
}

export function formatTime(date: Date) {
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

/** sr: "17. decembar 2026." · en: "December 17, 2026" */
export function formatDate(date: Date, lang: Lang) {
  const month = dictionaries[lang].calendar.months[date.getMonth()];
  return lang === "en"
    ? `${month} ${date.getDate()}, ${date.getFullYear()}`
    : `${date.getDate()}. ${month.toLowerCase()} ${date.getFullYear()}.`;
}

export function ageFrom(dateOfBirth: string | null) {
  if (!dateOfBirth) return null;
  const dob = parseYMD(dateOfBirth.slice(0, 10));
  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  const m = now.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < dob.getDate())) age--;
  return age;
}

/** 6x7 grid of dates for a month view (Monday first). */
export function monthGrid(year: number, month: number) {
  const first = new Date(year, month, 1);
  const start = startOfWeek(first);
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}
