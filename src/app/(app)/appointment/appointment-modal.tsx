"use client";

import { useEffect, useState, useTransition } from "react";
import { formatDate, formatTime, toYMD } from "@/lib/date";
import { STATUS_BADGE, STATUS_LABEL, doctorName, fullName } from "@/lib/format";
import type { ActionState, Appointment, Profile } from "@/lib/types";
import {
  createAppointment, deleteAppointment, setAppointmentStatus, updateAppointment, type AppointmentInput,
} from "./actions";

export type ModalState =
  | { mode: "create"; start: Date; end: Date }
  | { mode: "view"; appointment: Appointment }
  | { mode: "edit"; appointment: Appointment }
  | null;

type Props = {
  state: ModalState;
  onClose: () => void;
  onEdit: (a: Appointment) => void;
  me: Profile;
  doctors: Profile[];
  patients: Profile[];
  defaultDoctorId: string | null;
};

export function AppointmentModal({ state, onClose, onEdit, me, doctors, patients, defaultDoctorId }: Props) {
  useEffect(() => {
    if (!state) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [state, onClose]);

  if (!state) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 p-4 backdrop-blur-[2px]" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl">
        {state.mode === "view" ? (
          <Details appointment={state.appointment} me={me} onClose={onClose} onEdit={onEdit} />
        ) : (
          <EditForm
            key={state.mode === "edit" ? state.appointment.id : "new"}
            state={state}
            me={me}
            doctors={doctors}
            patients={patients}
            defaultDoctorId={defaultDoctorId}
            onClose={onClose}
          />
        )}
      </div>
    </div>
  );
}

/* ---------------- Create / edit ---------------- */

function EditForm({
  state, me, doctors, patients, defaultDoctorId, onClose,
}: {
  state: Extract<NonNullable<ModalState>, { mode: "create" | "edit" }>;
  me: Profile; doctors: Profile[]; patients: Profile[]; defaultDoctorId: string | null; onClose: () => void;
}) {
  const isDoctor = me.role === "doctor";
  const existing = state.mode === "edit" ? state.appointment : null;
  const start = existing ? new Date(existing.starts_at) : state.mode === "create" ? state.start : new Date();
  const end = existing ? new Date(existing.ends_at) : state.mode === "create" ? state.end : new Date();

  const [result, setResult] = useState<ActionState>();
  const [pending, startTransition] = useTransition();

  function submit(form: FormData) {
    const date = String(form.get("date"));
    const toIso = (time: string) => new Date(`${date}T${time}`).toISOString();

    const input: AppointmentInput = {
      title: String(form.get("title") ?? ""),
      description: String(form.get("description") ?? ""),
      starts_at: toIso(String(form.get("start"))),
      ends_at: toIso(String(form.get("end"))),
      doctor_id: String(form.get("doctor_id") ?? "") || undefined,
      patient_id: String(form.get("patient_id") ?? "") || undefined,
    };

    startTransition(async () => {
      const res = existing ? await updateAppointment(existing.id, input) : await createAppointment(input);
      setResult(res);
      if (res?.message) onClose();
    });
  }

  return (
    <form action={submit} className="space-y-4">
      <h2 className="text-lg font-semibold text-slate-900">{existing ? "Izmeni termin" : "Novi termin"}</h2>

      <div>
        <label className="label" htmlFor="title">Naziv</label>
        <input id="title" name="title" required defaultValue={existing?.title ?? ""} placeholder="npr. Kontrolni pregled" className="input" autoFocus />
      </div>

      {!existing && (isDoctor ? (
        <div>
          <label className="label" htmlFor="patient_id">Pacijent</label>
          <select id="patient_id" name="patient_id" required className="input" defaultValue="">
            <option value="" disabled>Izaberi pacijenta…</option>
            {patients.map((p) => (
              <option key={p.id} value={p.id}>{fullName(p)} — {p.email}</option>
            ))}
          </select>
        </div>
      ) : (
        <div>
          <label className="label" htmlFor="doctor_id">Doktor</label>
          <select id="doctor_id" name="doctor_id" required className="input" defaultValue={defaultDoctorId ?? ""}>
            <option value="" disabled>Izaberi doktora…</option>
            {doctors.map((d) => (
              <option key={d.id} value={d.id}>{doctorName(d)}{d.specialty ? ` — ${d.specialty}` : ""}</option>
            ))}
          </select>
        </div>
      ))}

      <div className="grid grid-cols-[1fr_auto_auto] gap-3">
        <div>
          <label className="label" htmlFor="date">Datum</label>
          <input id="date" name="date" type="date" required defaultValue={toYMD(start)} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="start">Od</label>
          <input id="start" name="start" type="time" step={900} required defaultValue={formatTime(start)} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="end">Do</label>
          <input id="end" name="end" type="time" step={900} required defaultValue={formatTime(end)} className="input" />
        </div>
      </div>

      <div>
        <label className="label" htmlFor="description">Opis (opciono)</label>
        <textarea id="description" name="description" rows={3} defaultValue={existing?.description ?? ""} className="input resize-none" />
      </div>

      {result?.error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-600">{result.error}</p>}

      <div className="flex justify-end gap-2 pt-2">
        <button type="button" onClick={onClose} className="btn-ghost">Otkaži</button>
        <button type="submit" disabled={pending} className="btn-primary">{pending ? "Čuvanje…" : "Sačuvaj"}</button>
      </div>
    </form>
  );
}

/* ---------------- Details ---------------- */

function Details({ appointment: a, me, onClose, onEdit }: { appointment: Appointment; me: Profile; onClose: () => void; onEdit: (a: Appointment) => void }) {
  const isDoctor = me.role === "doctor";
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const start = new Date(a.starts_at);
  const end = new Date(a.ends_at);
  const isFuture = start > new Date();

  const run = (fn: () => Promise<ActionState>) =>
    startTransition(async () => {
      const res = await fn();
      if (res?.error) setError(res.error);
      else onClose();
    });

  return (
    <div>
      <div className="flex items-start justify-between gap-4">
        <h2 className="text-lg font-semibold text-slate-900">{a.title}</h2>
        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_BADGE[a.status]}`}>{STATUS_LABEL[a.status]}</span>
      </div>

      <dl className="mt-4 space-y-3 text-sm">
        <Row label="Vreme">{formatDate(start)} · {formatTime(start)} – {formatTime(end)}</Row>
        <Row label="Doktor">{doctorName(a.doctor)}{a.doctor?.specialty ? ` (${a.doctor.specialty})` : ""}</Row>
        <Row label="Pacijent">{fullName(a.patient)}</Row>
        {a.description && <Row label="Opis">{a.description}</Row>}
      </dl>

      {error && <p className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}

      <div className="mt-6 flex flex-wrap justify-end gap-2">
        {a.status === "scheduled" && (isDoctor || isFuture) && (
          <button disabled={pending} onClick={() => onEdit(a)} className="btn-ghost">Izmeni</button>
        )}
        {a.status === "scheduled" && (isDoctor || isFuture) && (
          <button disabled={pending} onClick={() => run(() => setAppointmentStatus(a.id, "cancelled"))} className="btn-ghost text-red-600">
            Otkaži termin
          </button>
        )}
        {isDoctor && a.status === "scheduled" && (
          <button disabled={pending} onClick={() => run(() => setAppointmentStatus(a.id, "completed"))} className="btn-primary">
            Završen
          </button>
        )}
        {isDoctor && a.status !== "scheduled" && (
          <button disabled={pending} onClick={() => run(() => setAppointmentStatus(a.id, "scheduled"))} className="btn-ghost">
            Vrati na zakazan
          </button>
        )}
        {isDoctor && (
          <button
            disabled={pending}
            onClick={() => confirm("Obrisati termin trajno?") && run(() => deleteAppointment(a.id))}
            className="btn-ghost text-red-600"
          >
            Obriši
          </button>
        )}
        <button onClick={onClose} className="btn-ghost">Zatvori</button>
      </div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-4">
      <dt className="w-20 shrink-0 text-slate-500">{label}</dt>
      <dd className="text-slate-800">{children}</dd>
    </div>
  );
}
