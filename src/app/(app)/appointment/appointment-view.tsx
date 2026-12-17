"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  addDays, formatTime, isSameDay, monthGrid, parseYMD, startOfWeek, toYMD,
} from "@/lib/date";
import { doctorName, eventColor, fullName, initials } from "@/lib/format";
import type { Appointment, BusySlot, Profile } from "@/lib/types";
import { AppointmentModal, type ModalState } from "./appointment-modal";
import { useI18n } from "@/lib/i18n/client";

const START_HOUR = 7;
const END_HOUR = 21;
const HOUR_H = 64; // px per hour

type Props = {
  me: Profile;
  weekYMD: string;
  appointments: Appointment[];
  doctors: Profile[];
  patients: Profile[];
  busy: BusySlot[];
  selectedDoctorId: string | null;
};

export function AppointmentView({ me, weekYMD, appointments, doctors, patients, busy, selectedDoctorId }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const isDoctor = me.role === "doctor";
  const isAdmin = me.role === "admin";
  const { t } = useI18n();

  const weekStart = useMemo(() => parseYMD(weekYMD), [weekYMD]);
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart]);

  // Time-zone dependent parts render only in the browser.
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);

  const [modal, setModal] = useState<ModalState>(null);
  const [month, setMonth] = useState({ y: weekStart.getFullYear(), m: weekStart.getMonth() });
  useEffect(() => setMonth({ y: weekStart.getFullYear(), m: weekStart.getMonth() }), [weekStart]);

  function navigate(next: Record<string, string | null>) {
    const sp = new URLSearchParams(params.toString());
    Object.entries(next).forEach(([k, v]) => (v === null ? sp.delete(k) : sp.set(k, v)));
    router.push(`${pathname}?${sp.toString()}`);
  }
  const goToWeek = (d: Date) => navigate({ week: toYMD(startOfWeek(d)) });

  function openCreate(day: Date, minutes: number) {
    const start = new Date(day);
    start.setHours(0, minutes, 0, 0);
    const end = new Date(start.getTime() + 60 * 60_000);
    setModal({ mode: "create", start, end });
  }

  const visible = appointments.filter((a) => a.status !== "cancelled" && a.status !== "declined");
  const ownStarts = new Set(appointments.map((a) => new Date(a.starts_at).getTime()));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold text-brand-600">{t.calendar.title}</h1>
        <button
          className="btn-primary"
          onClick={() => {
            const base = new Date();
            base.setMinutes(0, 0, 0);
            base.setHours(base.getHours() + 1);
            setModal({ mode: "create", start: base, end: new Date(base.getTime() + 3600_000) });
          }}
        >
          <span className="text-lg leading-none">+</span> {t.calendar.newAppointment}
        </button>
      </div>

      <div className="card grid overflow-hidden lg:grid-cols-[300px_1fr]">
        {/* ---------- Sidebar ---------- */}
        <aside className="border-b border-slate-100 lg:border-b-0 lg:border-r">
          <MiniCalendar
            year={month.y}
            month={month.m}
            weekStart={weekStart}
            onMonth={(delta) => {
              const d = new Date(month.y, month.m + delta, 1);
              setMonth({ y: d.getFullYear(), m: d.getMonth() });
            }}
            onPick={goToWeek}
            today={now}
          />

          <div className="border-t border-slate-100 p-5">
            {isDoctor ? (
              <TodayList appointments={visible} now={now} onOpen={(a) => setModal({ mode: "view", appointment: a })} />
            ) : (
              <>
                <h3 className="mb-3 font-semibold text-slate-900">{t.calendar.doctors}</h3>
                {doctors.length === 0 && <p className="text-sm text-slate-500">{t.calendar.noDoctors}</p>}
                <ul className="space-y-1">
                  {isAdmin && (
                    <li>
                      <button
                        onClick={() => navigate({ doctor: null })}
                        className={`flex w-full items-center gap-3 rounded-2xl p-2.5 text-left transition ${!selectedDoctorId ? "bg-brand-50 ring-1 ring-brand-200" : "hover:bg-slate-50"}`}
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-semibold text-slate-600">∗</span>
                        <span className="text-sm font-medium text-slate-900">{t.admin.allDoctors}</span>
                      </button>
                    </li>
                  )}
                  {doctors.map((d) => (
                    <li key={d.id}>
                      <button
                        onClick={() => navigate({ doctor: d.id })}
                        className={`flex w-full items-center gap-3 rounded-2xl p-2.5 text-left transition ${d.id === selectedDoctorId ? "bg-brand-50 ring-1 ring-brand-200" : "hover:bg-slate-50"}`}
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-semibold text-slate-600">{initials(d)}</span>
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium text-slate-900">{doctorName(d)}</span>
                          <span className="block truncate text-xs text-brand-600">{d.specialty ?? t.nav.doctor}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
                {selectedDoctorId && !isAdmin && (
                  <p className="mt-4 flex items-center gap-2 text-xs text-slate-500">
                    <span className="inline-block h-3 w-3 rounded bg-[repeating-linear-gradient(45deg,#e2e8f0_0_3px,transparent_3px_6px)] ring-1 ring-slate-200" />
                    {t.calendar.busyLegend}
                  </p>
                )}
              </>
            )}
          </div>
        </aside>

        {/* ---------- Week grid ---------- */}
        <section className="min-w-0">
          <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 px-5 py-4">
            <h2 className="text-lg font-semibold text-slate-900">
              {t.calendar.months[days[3].getMonth()]} {days[3].getFullYear()}
            </h2>
            <button onClick={() => goToWeek(new Date())} className="rounded-full px-3.5 py-1 text-sm text-brand-600 ring-1 ring-brand-200 hover:bg-brand-50">
              {t.calendar.today}
            </button>
            <div className="flex">
              <IconButton label={t.calendar.prevWeek} onClick={() => goToWeek(addDays(weekStart, -7))} d="m15 18-6-6 6-6" />
              <IconButton label={t.calendar.nextWeek} onClick={() => goToWeek(addDays(weekStart, 7))} d="m9 18 6-6-6-6" />
            </div>
          </div>

          <div className="max-h-[70vh] overflow-auto">
            <div className="min-w-[760px]">
              {/* Day headers */}
              <div className="sticky top-0 z-20 grid grid-cols-[64px_repeat(7,1fr)] border-b border-slate-100 bg-white">
                <div className="py-3 text-center text-[11px] text-slate-400">
                  {now ? `GMT${now.getTimezoneOffset() <= 0 ? "+" : "-"}${Math.abs(now.getTimezoneOffset() / 60)}` : ""}
                </div>
                {days.map((d, i) => {
                  const today = now && isSameDay(d, now);
                  return (
                    <div key={i} className={`border-l border-slate-100 py-3 text-center text-xs font-medium uppercase ${today ? "text-brand-600" : "text-slate-500"}`}>
                      {t.calendar.weekdays[i]} {d.getDate()}
                    </div>
                  );
                })}
              </div>

              {/* Body */}
              <div className="relative grid grid-cols-[64px_repeat(7,1fr)]" style={{ height: (END_HOUR - START_HOUR) * HOUR_H }}>
                <div className="relative">
                  {Array.from({ length: END_HOUR - START_HOUR }, (_, i) => (
                    <div key={i} className="absolute right-2 -translate-y-1/2 text-[11px] text-slate-400" style={{ top: i * HOUR_H }}>
                      {i === 0 ? "" : `${String(START_HOUR + i).padStart(2, "0")}:00`}
                    </div>
                  ))}
                </div>

                {days.map((day, di) => {
                  const dayEvents = now ? layoutDay(visible, day) : [];
                  const dayBusy = now
                    ? busy.filter((b) => isSameDay(new Date(b.starts_at), day) && !ownStarts.has(new Date(b.starts_at).getTime()))
                    : [];
                  const isPastDay = now ? startOfDayMs(day) < startOfDayMs(now) : false;

                  return (
                    <div
                      key={di}
                      className={`relative border-l border-slate-100 ${isPastDay ? "bg-slate-50/60" : ""}`}
                      onClick={(e) => {
                        if (e.target !== e.currentTarget) return;
                        const y = e.nativeEvent.offsetY;
                        const minutes = START_HOUR * 60 + Math.floor((y / HOUR_H) * 2) * 30;
                        openCreate(day, minutes);
                      }}
                    >
                      {Array.from({ length: END_HOUR - START_HOUR }, (_, i) => (
                        <div key={i} className="pointer-events-none absolute inset-x-0 border-t border-slate-100" style={{ top: i * HOUR_H }} />
                      ))}

                      {dayBusy.map((b, i) => {
                        const pos = position(new Date(b.starts_at), new Date(b.ends_at));
                        return (
                          <div
                            key={`b${i}`}
                            title={t.calendar.busy}
                            className="pointer-events-none absolute inset-x-1 rounded-lg bg-[repeating-linear-gradient(45deg,#f1f5f9_0_6px,#e2e8f0_6px_8px)] ring-1 ring-slate-200"
                            style={pos}
                          />
                        );
                      })}

                      {dayEvents.map(({ a, lane, lanes }) => {
                        const start = new Date(a.starts_at);
                        const end = new Date(a.ends_at);
                        const pos = position(start, end);
                        const done = a.status === "completed";
                        return (
                          <button
                            key={a.id}
                            onClick={() => setModal({ mode: "view", appointment: a })}
                            className={`absolute overflow-hidden rounded-xl border px-2.5 py-1.5 text-left text-xs shadow-sm transition hover:brightness-95 ${a.status === "pending" ? "border-dashed border-amber-400 bg-amber-50 text-amber-900" : eventColor(a.title)} ${done ? "opacity-60" : ""}`}
                            style={{
                              ...pos,
                              left: `calc(${(lane / lanes) * 100}% + 4px)`,
                              width: `calc(${100 / lanes}% - 8px)`,
                            }}
                          >
                            <p className="truncate font-semibold">{a.status === "pending" && <span title={t.status.pending}>⏳ </span>}{a.title}</p>
                            <p className="truncate opacity-80">{formatTime(start)} – {formatTime(end)}</p>
                            <p className="truncate opacity-70">
                              {isDoctor ? fullName(a.patient) : isAdmin ? `${doctorName(a.doctor)} · ${fullName(a.patient)}` : doctorName(a.doctor)}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  );
                })}

                {/* Current time line */}
                {now && days.some((d) => isSameDay(d, now)) && now.getHours() >= START_HOUR && now.getHours() < END_HOUR && (
                  <div
                    className="pointer-events-none absolute right-0 left-[64px] z-10 border-t border-dashed border-brand-500"
                    style={{ top: ((now.getHours() - START_HOUR) * 60 + now.getMinutes()) / 60 * HOUR_H }}
                  >
                    <span className="absolute -top-[5px] -left-[5px] h-2.5 w-2.5 rounded-full bg-brand-500" />
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>

      <AppointmentModal
        state={modal}
        onClose={() => setModal(null)}
        onEdit={(a) => setModal({ mode: "edit", appointment: a })}
        me={me}
        doctors={doctors}
        patients={patients}
        defaultDoctorId={selectedDoctorId}
      />
    </div>
  );
}

/* ---------------- helpers ---------------- */

function startOfDayMs(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

function position(start: Date, end: Date) {
  const startMin = Math.max(start.getHours() * 60 + start.getMinutes(), START_HOUR * 60);
  const endMinRaw = isSameDay(start, end) ? end.getHours() * 60 + end.getMinutes() : 24 * 60;
  const endMin = Math.min(endMinRaw, END_HOUR * 60);
  const top = ((startMin - START_HOUR * 60) / 60) * HOUR_H;
  const height = Math.max(((endMin - startMin) / 60) * HOUR_H - 2, 22);
  return { top, height };
}

/** Puts overlapping events side by side. */
function layoutDay(appointments: Appointment[], day: Date) {
  const items = appointments
    .filter((a) => isSameDay(new Date(a.starts_at), day))
    .sort((x, y) => x.starts_at.localeCompare(y.starts_at));

  const laneEnds: number[] = [];
  const placed = items.map((a) => {
    const s = new Date(a.starts_at).getTime();
    let lane = laneEnds.findIndex((end) => end <= s);
    if (lane === -1) lane = laneEnds.length;
    laneEnds[lane] = new Date(a.ends_at).getTime();
    return { a, lane };
  });
  const lanes = Math.max(1, laneEnds.length);
  return placed.map((p) => ({ ...p, lanes }));
}

function IconButton({ label, onClick, d }: { label: string; onClick: () => void; d: string }) {
  return (
    <button onClick={onClick} aria-label={label} className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d={d} /></svg>
    </button>
  );
}

function MiniCalendar({
  year, month, weekStart, onMonth, onPick, today,
}: {
  year: number; month: number; weekStart: Date; today: Date | null;
  onMonth: (delta: number) => void; onPick: (d: Date) => void;
}) {
  const { t } = useI18n();
  const cells = monthGrid(year, month);
  const weekEnd = addDays(weekStart, 6);

  return (
    <div className="p-5">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="font-semibold text-slate-900">{t.calendar.months[month]} {year}</h3>
        <div className="flex gap-1">
          <IconButton label={t.calendar.prevMonth} onClick={() => onMonth(-1)} d="m15 18-6-6 6-6" />
          <IconButton label={t.calendar.nextMonth} onClick={() => onMonth(1)} d="m9 18 6-6-6-6" />
        </div>
      </div>
      <div className="grid grid-cols-7 gap-y-1 text-center text-xs">
        {t.calendar.weekdays.map((w) => (
          <div key={w} className="pb-1 font-medium text-slate-400">{w}</div>
        ))}
        {cells.map((d, i) => {
          const inMonth = d.getMonth() === month;
          const inWeek = d >= weekStart && d <= weekEnd;
          const isToday = today && isSameDay(d, today);
          const col = i % 7;
          return (
            <button
              key={i}
              onClick={() => onPick(d)}
              className={[
                "h-8 text-sm transition",
                inWeek ? "bg-brand-50 ring-1 ring-inset ring-brand-200" : "",
                inWeek && col === 0 ? "rounded-l-full" : "",
                inWeek && col === 6 ? "rounded-r-full" : "",
                !inWeek ? "rounded-full hover:bg-slate-100" : "",
                inMonth ? "text-slate-700" : "text-slate-300",
              ].join(" ")}
            >
              <span className={`inline-flex h-7 w-7 items-center justify-center rounded-full ${isToday ? "bg-brand-500 font-semibold text-white" : ""}`}>
                {d.getDate()}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function TodayList({ appointments, now, onOpen }: { appointments: Appointment[]; now: Date | null; onOpen: (a: Appointment) => void }) {
  const { t } = useI18n();
  const today = now ? appointments.filter((a) => isSameDay(new Date(a.starts_at), now)) : [];
  return (
    <>
      <h3 className="mb-3 font-semibold text-slate-900">{t.calendar.todayList}</h3>
      {today.length === 0 ? (
        <p className="text-sm text-slate-500">{t.calendar.noToday}</p>
      ) : (
        <ul className="space-y-1">
          {today.map((a) => (
            <li key={a.id}>
              <button onClick={() => onOpen(a)} className="flex w-full items-center gap-3 rounded-2xl p-2.5 text-left hover:bg-slate-50">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-semibold text-slate-600">
                  {a.patient ? initials(a.patient) : "?"}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-slate-900">{fullName(a.patient)}</span>
                  <span className="block truncate text-xs text-brand-600">{a.title}</span>
                </span>
                <span className="text-xs text-slate-500">
                  {formatTime(new Date(a.starts_at))}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
