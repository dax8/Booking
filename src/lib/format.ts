import type { AppointmentStatus, PersonRef } from "./types";

export function initials(p: Pick<PersonRef, "first_name" | "last_name">) {
  return `${p.first_name?.[0] ?? ""}${p.last_name?.[0] ?? ""}`.toUpperCase() || "?";
}

export function fullName(p: Pick<PersonRef, "first_name" | "last_name"> | null | undefined) {
  if (!p) return "—";
  return `${p.first_name} ${p.last_name}`.trim() || "—";
}

export function doctorName(p: Pick<PersonRef, "first_name" | "last_name"> | null | undefined) {
  return p ? `Dr. ${fullName(p)}` : "—";
}

export const STATUS_LABEL: Record<AppointmentStatus, string> = {
  scheduled: "Zakazan",
  completed: "Završen",
  cancelled: "Otkazan",
};

export const STATUS_BADGE: Record<AppointmentStatus, string> = {
  scheduled: "bg-brand-50 text-brand-700",
  completed: "bg-emerald-50 text-emerald-700",
  cancelled: "bg-slate-100 text-slate-500",
};

/** Pastel color set for calendar events, picked by a stable hash. */
const EVENT_COLORS = [
  "border-violet-300 bg-violet-50 text-violet-900",
  "border-lime-300 bg-lime-50 text-lime-900",
  "border-rose-300 bg-rose-50 text-rose-900",
  "border-amber-300 bg-amber-50 text-amber-900",
  "border-sky-300 bg-sky-50 text-sky-900",
];

export function eventColor(key: string) {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return EVENT_COLORS[h % EVENT_COLORS.length];
}
