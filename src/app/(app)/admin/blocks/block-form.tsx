"use client";

import { useState, useTransition } from "react";
import { useI18n } from "@/lib/i18n/client";
import { addDays, parseYMD, toYMD } from "@/lib/date";
import { doctorName } from "@/lib/format";
import type { ActionState, BlockKind, Profile } from "@/lib/types";
import { createBlock } from "../actions";

const KINDS: BlockKind[] = ["holiday", "vacation", "other"];

export function BlockForm({ doctors }: { doctors: Profile[] }) {
  const { t } = useI18n();
  const today = toYMD(new Date());
  const [kind, setKind] = useState<BlockKind>("holiday");
  const [doctorId, setDoctorId] = useState("");
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);
  const [allDay, setAllDay] = useState(true);
  const [result, setResult] = useState<ActionState>();
  const [pending, startTransition] = useTransition();

  function submit(form: FormData) {
    // Dates are local to the admin's browser: whole days run from midnight to midnight.
    const startDay = parseYMD(from);
    const endDay = parseYMD(to < from ? from : to);
    const starts = allDay ? startDay : new Date(`${from}T${form.get("from_time")}`);
    const ends = allDay ? addDays(endDay, 1) : new Date(`${to < from ? from : to}T${form.get("to_time")}`);

    startTransition(async () => {
      const res = await createBlock({
        kind,
        title: String(form.get("title") ?? ""),
        doctor_id: kind === "holiday" ? null : doctorId || null,
        starts_at: starts.toISOString(),
        ends_at: ends.toISOString(),
        all_day: allDay,
      });
      setResult(res);
    });
  }

  return (
    <form action={submit} className="space-y-4">
      <div>
        <label className="label" htmlFor="b_kind">{t.blocks.kind}</label>
        <div id="b_kind" className="grid grid-cols-3 gap-2">
          {KINDS.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setKind(k)}
              aria-pressed={kind === k}
              className={`rounded-xl px-2 py-2.5 text-sm font-medium ring-1 transition ${
                kind === k ? "bg-brand-50 text-brand-700 ring-brand-300" : "bg-white text-slate-600 ring-slate-200 hover:bg-slate-50"
              }`}
            >
              {t.blocks.kinds[k]}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="label" htmlFor="b_title">{t.blocks.name}</label>
        <input id="b_title" name="title" required placeholder={t.blocks.namePlaceholder} className="input" />
      </div>

      <div>
        <label className="label" htmlFor="b_doctor">{t.blocks.doctor}</label>
        <select
          id="b_doctor"
          value={kind === "holiday" ? "" : doctorId}
          onChange={(e) => setDoctorId(e.target.value)}
          disabled={kind === "holiday"}
          required={kind === "vacation"}
          className="input disabled:bg-slate-50 disabled:text-slate-500"
        >
          <option value="">{t.blocks.allDoctors}</option>
          {doctors.map((d) => (
            <option key={d.id} value={d.id}>{doctorName(d)}{d.specialty ? ` — ${d.specialty}` : ""}</option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="b_from">{t.blocks.from}</label>
          <input id="b_from" type="date" required value={from} onChange={(e) => { setFrom(e.target.value); if (e.target.value > to) setTo(e.target.value); }} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="b_to">{t.blocks.to}</label>
          <input id="b_to" type="date" required min={from} value={to} onChange={(e) => setTo(e.target.value)} className="input" />
        </div>
      </div>

      <label className="flex cursor-pointer items-center gap-3 text-sm text-slate-700">
        <input type="checkbox" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} className="h-4 w-4 accent-brand-500" />
        {t.blocks.allDay}
      </label>

      {!allDay && (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="b_from_time">{t.blocks.fromTime}</label>
            <input id="b_from_time" name="from_time" type="time" step={900} required defaultValue="08:00" className="input" />
          </div>
          <div>
            <label className="label" htmlFor="b_to_time">{t.blocks.toTime}</label>
            <input id="b_to_time" name="to_time" type="time" step={900} required defaultValue="12:00" className="input" />
          </div>
        </div>
      )}

      {result?.error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-600">{result.error}</p>}
      {result?.message && <p className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{result.message}</p>}

      <button type="submit" disabled={pending} className="btn-primary w-full">
        {pending ? t.blocks.saving : t.blocks.save}
      </button>
    </form>
  );
}
