// Helpers for admin-defined calendar blocks (holidays, doctor leave).
import { addDays, formatDate, formatTime, startOfDay } from "./date";
import { doctorName } from "./format";
import type { CalendarBlock } from "./types";
import type { Dict, Lang } from "./i18n/dictionaries";

export const BLOCK_BADGE: Record<CalendarBlock["kind"], string> = {
  holiday: "bg-rose-50 text-rose-700",
  vacation: "bg-sky-50 text-sky-700",
  other: "bg-slate-100 text-slate-600",
};

/** "24. decembar 2026. – 2. januar 2027." / "18. decembar 2026. · 08:00 – 12:00" */
export function blockPeriod(b: CalendarBlock, lang: Lang) {
  const s = new Date(b.starts_at);
  const e = new Date(b.ends_at);
  if (b.all_day) {
    const last = addDays(e, -1); // stored end is the midnight after the last day
    return s.toDateString() === last.toDateString()
      ? formatDate(s, lang)
      : `${formatDate(s, lang)} – ${formatDate(last, lang)}`;
  }
  return s.toDateString() === e.toDateString()
    ? `${formatDate(s, lang)} · ${formatTime(s)} – ${formatTime(e)}`
    : `${formatDate(s, lang)} ${formatTime(s)} – ${formatDate(e, lang)} ${formatTime(e)}`;
}

export function blockWho(b: CalendarBlock, t: Dict) {
  return b.doctor_id ? doctorName(b.doctor) : t.blocks.allDoctors;
}

/** Part of a block that falls on the given local day, or null. */
export function blockOnDay(b: CalendarBlock, day: Date) {
  const dayStart = startOfDay(day);
  const dayEnd = addDays(dayStart, 1);
  const s = new Date(b.starts_at);
  const e = new Date(b.ends_at);
  if (s >= dayEnd || e <= dayStart) return null;
  return {
    start: s > dayStart ? s : dayStart,
    end: e < dayEnd ? e : dayEnd,
    fullDay: s <= dayStart && e >= dayEnd,
  };
}

/** Blocks touching a local day (for badges in the mini calendar / day strip). */
export function blocksOnDay(blocks: CalendarBlock[], day: Date) {
  return blocks.filter((b) => blockOnDay(b, day));
}

