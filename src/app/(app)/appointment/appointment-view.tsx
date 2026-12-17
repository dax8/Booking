"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  addDays, formatDate, formatTime, isSameDay, monthGrid, parseYMD, startOfWeek, toYMD,
} from "@/lib/date";
import { STATUS_BADGE, doctorName, eventColor, fullName, initials } from "@/lib/format";
import type { Appointment, AppointmentStatus, BusySlot, CalendarBlock, Profile } from "@/lib/types";
import { blockOnDay, blocksOnDay } from "@/lib/blocks";
import { deleteBlock } from "@/app/(app)/admin/actions";
import { AppointmentModal, type ModalState } from "./appointment-modal";
import { useI18n } from "@/lib/i18n/client";

/** True on phone-sized screens (below Tailwind's md breakpoint). */
function useIsMobile() {
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const update = () => setMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return mobile;
}

const START_HOUR = 7;
const END_HOUR = 21;
const HOUR_H = 64; // px per hour

export type DayMarker = { starts_at: string; status: AppointmentStatus };
type DayInfo = { count: number; pending: number };

/** Striped look per block type (holiday = rose, leave = sky). */
const BLOCK_STYLE: Record<CalendarBlock["kind"], string> = {
  holiday: "bg-[repeating-linear-gradient(135deg,#fff1f2_0_8px,#ffe4e6_8px_16px)] text-rose-700 border-rose-200",
  vacation: "bg-[repeating-linear-gradient(135deg,#f0f9ff_0_8px,#e0f2fe_8px_16px)] text-sky-700 border-sky-200",
  other: "bg-[repeating-linear-gradient(135deg,#f8fafc_0_8px,#f1f5f9_8px_16px)] text-slate-600 border-slate-200",
};

type Props = {
  me: Profile;
  blocks: CalendarBlock[];
  markers: DayMarker[];
  upcoming: Appointment[];
  weekYMD: string;
  appointments: Appointment[];
  doctors: Profile[];
  patients: Profile[];
  busy: BusySlot[];
  selectedDoctorId: string | null;
};

export function AppointmentView({ me, weekYMD, appointments, doctors, patients, busy, selectedDoctorId, markers, upcoming, blocks }: Props) {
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

  const isMobile = useIsMobile();
  // Phone shows one day at a time; this is the day in focus (YYYY-MM-DD).
  const [focusYMD, setFocusYMD] = useState<string | null>(null);
  useEffect(() => {
    if (!now) return;
    setFocusYMD((cur) => {
      const inWeek = (ymd: string | null) => !!ymd && days.some((d) => toYMD(d) === ymd);
      if (inWeek(cur)) return cur;
      const today = toYMD(now);
      return inWeek(today) ? today : toYMD(days[0]);
    });
  }, [days, now]);
  const focusDate = focusYMD ? parseYMD(focusYMD) : days[0];
  const shownDays = isMobile ? [focusDate] : days;

  /** Focus a day; switches week when needed. */
  function focusDay(d: Date) {
    setFocusYMD(toYMD(d));
    if (startOfWeek(d).getTime() !== weekStart.getTime()) goToWeek(d);
  }

  // Start the grid scrolled to 08:00 instead of the top.
  const gridRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (gridRef.current) gridRef.current.scrollTop = (8 - START_HOUR) * HOUR_H;
  }, []);

  const [modal, setModal] = useState<ModalState>(null);
  const [month, setMonth] = useState({ y: weekStart.getFullYear(), m: weekStart.getMonth() });
  useEffect(() => setMonth({ y: weekStart.getFullYear(), m: weekStart.getMonth() }), [weekStart]);

  function navigate(next: Record<string, string | null>) {
    const sp = new URLSearchParams(params.toString());
    Object.entries(next).forEach(([k, v]) => (v === null ? sp.delete(k) : sp.set(k, v)));
    router.push(`${pathname}?${sp.toString()}`, { scroll: false });
  }
  const goToWeek = (d: Date) => navigate({ week: toYMD(startOfWeek(d)) });

  function openCreate(day: Date, minutes: number) {
    const start = new Date(day);
    start.setHours(0, minutes, 0, 0);
    const end = new Date(start.getTime() + 60 * 60_000);
    setModal({ mode: "create", start, end });
  }

  // Appointments per local day, for the dots on the mini calendar (browser time zone → after mount).
  const dayInfo = useMemo(() => {
    const map = new Map<string, DayInfo>();
    if (!now) return map;
    for (const m of markers) {
      const key = toYMD(new Date(m.starts_at));
      const info = map.get(key) ?? { count: 0, pending: 0 };
      info.count++;
      if (m.status === "pending") info.pending++;
      map.set(key, info);
    }
    return map;
  }, [markers, now]);

  /** Sidebar click: jump the calendar to that week and open the appointment. */
  function openFromList(a: Appointment) {
    focusDay(new Date(a.starts_at));
    setModal({ mode: "view", appointment: a });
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
        {/* ---------- Sidebar (below the calendar on phones) ---------- */}
        <aside className="order-2 border-t border-slate-100 lg:order-1 lg:border-t-0 lg:border-r">
          <MiniCalendar
            year={month.y}
            month={month.m}
            weekStart={weekStart}
            onMonth={(delta) => {
              const d = new Date(month.y, month.m + delta, 1);
              setMonth({ y: d.getFullYear(), m: d.getMonth() });
            }}
            onPick={focusDay}
            today={now}
            dayInfo={dayInfo}
            blocks={blocks}
          />

          <div className="border-t border-slate-100 p-5">
            {isDoctor ? (
              <UpcomingList appointments={upcoming} now={now} onOpen={openFromList} />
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

        {/* ---------- Week grid (day view on phones) ---------- */}
        <section className="order-1 min-w-0 lg:order-2">
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-4 py-3 sm:gap-3 sm:px-5 sm:py-4">
            <h2 className="text-lg font-semibold text-slate-900">
              {t.calendar.months[(isMobile ? focusDate : days[3]).getMonth()]} {(isMobile ? focusDate : days[3]).getFullYear()}
            </h2>
            <button
              onClick={() => focusDay(new Date())}
              className="rounded-full px-3.5 py-1.5 text-sm text-brand-600 ring-1 ring-brand-200 hover:bg-brand-50"
            >
              {t.calendar.today}
            </button>
            <div className="ml-auto flex md:ml-0">
              {isMobile ? (
                <>
                  <IconButton label={t.calendar.prevDay} onClick={() => focusDay(addDays(focusDate, -1))} d="m15 18-6-6 6-6" />
                  <IconButton label={t.calendar.nextDay} onClick={() => focusDay(addDays(focusDate, 1))} d="m9 18 6-6-6-6" />
                </>
              ) : (
                <>
                  <IconButton label={t.calendar.prevWeek} onClick={() => goToWeek(addDays(weekStart, -7))} d="m15 18-6-6 6-6" />
                  <IconButton label={t.calendar.nextWeek} onClick={() => goToWeek(addDays(weekStart, 7))} d="m9 18 6-6-6-6" />
                </>
              )}
            </div>

            {/* Phones: pick the doctor right here instead of scrolling to the sidebar */}
            {!isDoctor && isMobile && doctors.length > 0 && (
              <select
                value={selectedDoctorId ?? ""}
                onChange={(e) => navigate({ doctor: e.target.value || null })}
                aria-label={t.calendar.doctors}
                className="input mt-1 w-full py-2"
              >
                {isAdmin && <option value="">{t.admin.allDoctors}</option>}
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>{doctorName(d)}{d.specialty ? ` — ${d.specialty}` : ""}</option>
                ))}
              </select>
            )}
          </div>

          {/* Phones: strip with the 7 days of the week */}
          {isMobile && (
            <div className="grid grid-cols-7 gap-1 border-b border-slate-100 px-2 py-2">
              {days.map((d, i) => {
                const active = isSameDay(d, focusDate);
                const today = now && isSameDay(d, now);
                const info = dayInfo.get(toYMD(d));
                const dayBlocks = now ? blocksOnDay(blocks, d) : [];
                return (
                  <button
                    key={i}
                    onClick={() => setFocusYMD(toYMD(d))}
                    title={dayBlocks.map((b) => b.title).join(", ") || undefined}
                    className={`relative flex flex-col items-center rounded-2xl py-1.5 transition ${
                      active ? "bg-brand-500 text-white" : dayBlocks.length ? "bg-rose-50 text-rose-600" : today ? "text-brand-600" : "text-slate-600"
                    }`}
                  >
                    <span className="text-[11px] font-medium uppercase">{t.calendar.weekdays[i]}</span>
                    <span className="text-base font-semibold">{d.getDate()}</span>
                    <span
                      className={`mt-0.5 h-1.5 w-1.5 rounded-full ${
                        info ? (info.pending ? "bg-amber-500" : active ? "bg-white" : "bg-brand-500") : "bg-transparent"
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          )}

          <div ref={gridRef} className="max-h-[65dvh] overflow-auto md:max-h-[70vh]">
            <div className={isMobile ? "" : "min-w-[760px]"}>
              {/* Day headers (desktop) */}
              {!isMobile && (
                <div className="sticky top-0 z-20 grid border-b border-slate-100 bg-white" style={{ gridTemplateColumns: `64px repeat(${shownDays.length}, minmax(0, 1fr))` }}>
                  <div className="py-3 text-center text-[11px] text-slate-400">
                    {now ? `GMT${now.getTimezoneOffset() <= 0 ? "+" : "-"}${Math.abs(now.getTimezoneOffset() / 60)}` : ""}
                  </div>
                  {shownDays.map((d) => {
                    const today = now && isSameDay(d, now);
                    return (
                      <div key={toYMD(d)} className={`border-l border-slate-100 py-3 text-center text-xs font-medium uppercase ${today ? "text-brand-600" : "text-slate-500"}`}>
                        {t.calendar.weekdays[(d.getDay() + 6) % 7]} {d.getDate()}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Body */}
              <div
                className="relative grid"
                style={{
                  height: (END_HOUR - START_HOUR) * HOUR_H,
                  gridTemplateColumns: `${isMobile ? 52 : 64}px repeat(${shownDays.length}, minmax(0, 1fr))`,
                }}
              >
                <div className="relative">
                  {Array.from({ length: END_HOUR - START_HOUR }, (_, i) => (
                    <div key={i} className="absolute right-2 -translate-y-1/2 text-[11px] text-slate-400" style={{ top: i * HOUR_H }}>
                      {i === 0 ? "" : `${String(START_HOUR + i).padStart(2, "0")}:00`}
                    </div>
                  ))}
                </div>

                {shownDays.map((day, di) => {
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

                      {blocks.map((b) => {
                        const seg = now ? blockOnDay(b, day) : null;
                        if (!seg) return null;
                        const sMin = seg.start.getHours() * 60 + seg.start.getMinutes();
                        const eMin = seg.fullDay || !isSameDay(seg.start, seg.end) ? 24 * 60 : seg.end.getHours() * 60 + seg.end.getMinutes();
                        if (eMin <= START_HOUR * 60 || sMin >= END_HOUR * 60) return null;
                        const top = ((Math.max(sMin, START_HOUR * 60) - START_HOUR * 60) / 60) * HOUR_H;
                        const height = ((Math.min(eMin, END_HOUR * 60) - Math.max(sMin, START_HOUR * 60)) / 60) * HOUR_H;
                        const label = (
                          <>
                            <span className="text-[11px] font-semibold uppercase tracking-wide">{t.blocks.kinds[b.kind]}</span>
                            <span className="line-clamp-2 text-xs font-medium">{b.title}</span>
                            {isAdmin && b.doctor_id && <span className="truncate text-[11px] opacity-80">{doctorName(b.doctor)}</span>}
                          </>
                        );
                        const cls = `absolute inset-x-0 flex flex-col items-center gap-0.5 overflow-hidden border-y px-1.5 pt-2 text-center ${BLOCK_STYLE[b.kind]}`;
                        return isAdmin ? (
                          <button
                            key={`blk-${b.id}`}
                            title={`${b.title} — ${t.blocks.remove}?`}
                            className={`${cls} cursor-pointer hover:brightness-95`}
                            style={{ top, height }}
                            onClick={() => {
                              if (confirm(`${b.title}\n\n${t.blocks.confirmRemove}`)) void deleteBlock(b.id);
                            }}
                          >
                            {label}
                          </button>
                        ) : (
                          <div key={`blk-${b.id}`} title={b.title} className={cls} style={{ top, height }}>
                            {label}
                          </div>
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
                {now && shownDays.some((d) => isSameDay(d, now)) && now.getHours() >= START_HOUR && now.getHours() < END_HOUR && (
                  <div
                    className={`pointer-events-none absolute right-0 z-10 border-t border-dashed border-brand-500 ${isMobile ? "left-[52px]" : "left-[64px]"}`}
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
    <button onClick={onClick} aria-label={label} className="rounded-full p-2.5 text-slate-500 hover:bg-slate-100 md:p-1.5">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d={d} /></svg>
    </button>
  );
}

function MiniCalendar({
  year, month, weekStart, onMonth, onPick, today, dayInfo, blocks,
}: {
  year: number; month: number; weekStart: Date; today: Date | null; dayInfo: Map<string, DayInfo>; blocks: CalendarBlock[];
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
          const info = dayInfo.get(toYMD(d));
          const dayBlocks = today ? blocksOnDay(blocks, d) : [];
          const tip = [
            ...dayBlocks.map((b) => `${t.blocks.kinds[b.kind]}: ${b.title}`),
            info ? t.calendar.dayCount.replace("{n}", String(info.count)) : "",
            info?.pending ? t.calendar.dayPending.replace("{n}", String(info.pending)) : "",
          ].filter(Boolean).join(", ") || undefined;
          return (
            <button
              key={i}
              onClick={() => onPick(d)}
              title={tip}
              aria-label={tip ? `${d.getDate()} — ${tip}` : undefined}
              className={[
                "relative h-11 text-sm transition md:h-9",
                inWeek ? "bg-brand-50" : "",
                inWeek && col === 0 ? "rounded-l-full" : "",
                inWeek && col === 6 ? "rounded-r-full" : "",
                !inWeek ? "rounded-full hover:bg-slate-100" : "",
                inMonth ? "text-slate-700" : "text-slate-300",
              ].join(" ")}
            >
              <span className={`inline-flex h-9 w-9 items-center md:h-7 md:w-7 justify-center rounded-full ${isToday ? "bg-brand-500 font-semibold text-white" : dayBlocks.length ? "bg-rose-100 text-rose-700" : ""} ${info && !isToday ? "font-semibold" : ""}`}>
                {d.getDate()}
              </span>
              {info && (
                // Notification badge: number of appointments that day (amber = has pending requests).
                <span
                  className={`absolute -top-0.5 right-0 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-semibold leading-none text-white ring-2 ring-white ${
                    info.pending ? "bg-amber-500" : "bg-brand-500"
                  } ${inMonth ? "" : "opacity-50"}`}
                >
                  {info.count > 9 ? "9+" : info.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Doctor's sidebar: all upcoming appointments grouped by day. */
function UpcomingList({ appointments, now, onOpen }: { appointments: Appointment[]; now: Date | null; onOpen: (a: Appointment) => void }) {
  const { lang, t } = useI18n();
  if (!now) return <h3 className="mb-3 font-semibold text-slate-900">{t.calendar.todayList}</h3>;

  const items = appointments.filter((a) => new Date(a.ends_at) >= now);
  const groups: { key: string; date: Date; items: Appointment[] }[] = [];
  for (const a of items) {
    const date = new Date(a.starts_at);
    const key = toYMD(date);
    const last = groups[groups.length - 1];
    if (last?.key === key) last.items.push(a);
    else groups.push({ key, date, items: [a] });
  }

  return (
    <>
      <h3 className="mb-3 flex items-center gap-2 font-semibold text-slate-900">
        {t.calendar.todayList}
        {items.length > 0 && <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-600">{items.length}</span>}
      </h3>
      {items.length === 0 ? (
        <p className="text-sm text-slate-500">{t.calendar.noToday}</p>
      ) : (
        <div className="-mx-1 max-h-[45vh] space-y-4 overflow-y-auto px-1">
          {groups.map((g) => {
            const weekday = t.calendar.weekdays[(g.date.getDay() + 6) % 7];
            return (
              <div key={g.key}>
                <p className="mb-1 px-2.5 text-xs font-medium uppercase tracking-wide text-slate-400">
                  {isSameDay(g.date, now) ? t.calendar.today : `${weekday}, ${formatDate(g.date, lang)}`}
                </p>
                <ul className="space-y-1">
                  {g.items.map((a) => (
                    <li key={a.id}>
                      <button onClick={() => onOpen(a)} className="flex w-full items-center gap-3 rounded-2xl p-2.5 text-left hover:bg-slate-50">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-semibold text-slate-600">
                          {a.patient ? initials(a.patient) : "?"}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-slate-900">{fullName(a.patient)}</span>
                          <span className="block truncate text-xs text-brand-600">{a.title}</span>
                        </span>
                        <span className="flex shrink-0 flex-col items-end gap-1">
                          <span className="text-xs text-slate-500">{formatTime(new Date(a.starts_at))}</span>
                          {a.status === "pending" && (
                            <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-medium ${STATUS_BADGE.pending}`}>{t.status.pending}</span>
                          )}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
