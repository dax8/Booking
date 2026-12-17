"use client";

import { useEffect, useState, useTransition } from "react";
import { formatDate, formatTime, toYMD } from "@/lib/date";
import { STATUS_BADGE, doctorName, fullName } from "@/lib/format";
import { useI18n } from "@/lib/i18n/client";
import type { ActionState, Appointment, Profile } from "@/lib/types";
import {
  createAppointment, deleteAppointment, respondToRequest, setAppointmentStatus, updateAppointment, type AppointmentInput,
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
    // Keep the page behind from scrolling while the dialog is open (important on phones).
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [state, onClose]);

  if (!state) return null;

  return (
    // Phone: bottom sheet that can fill the screen. Desktop: centered dialog.
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/30 backdrop-blur-[2px] sm:items-center sm:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="flex max-h-[92dvh] w-full flex-col overflow-y-auto overscroll-contain rounded-t-3xl bg-white px-5 pt-3 shadow-xl sm:max-h-[90dvh] sm:max-w-md sm:rounded-3xl sm:px-6 sm:pt-6"
      >
        <div className="mx-auto mb-3 h-1.5 w-10 shrink-0 rounded-full bg-slate-200 sm:hidden" aria-hidden />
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

/** Action buttons stay visible at the bottom while the dialog content scrolls. */
const STICKY_FOOTER =
  "sticky bottom-0 -mx-5 mt-2 flex justify-end gap-2 border-t border-slate-100 bg-white px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:-mx-6 sm:px-6";

/* ---------------- Create / edit ---------------- */

function EditForm({
  state, me, doctors, patients, defaultDoctorId, onClose,
}: {
  state: Extract<NonNullable<ModalState>, { mode: "create" | "edit" }>;
  me: Profile; doctors: Profile[]; patients: Profile[]; defaultDoctorId: string | null; onClose: () => void;
}) {
  const isDoctor = me.role === "doctor";
  const isAdmin = me.role === "admin";
  const { t } = useI18n();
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
      <h2 className="text-lg font-semibold text-slate-900">{existing ? t.modal.editTitle : t.modal.newTitle}</h2>

      <div>
        <label className="label" htmlFor="title">{t.modal.name}</label>
        <input id="title" name="title" required defaultValue={existing?.title ?? ""} placeholder={t.modal.namePlaceholder} className="input" autoFocus />
      </div>

      {!existing && (isDoctor || isAdmin) && (
        <div>
          <label className="label" htmlFor="patient_id">{t.modal.patient}</label>
          <select id="patient_id" name="patient_id" required className="input" defaultValue="">
            <option value="" disabled>{t.modal.choosePatient}</option>
            {patients.map((p) => (
              <option key={p.id} value={p.id}>{fullName(p)} — {p.email}</option>
            ))}
          </select>
        </div>
      )}
      {!existing && !isDoctor && (
        <div>
          <label className="label" htmlFor="doctor_id">{t.modal.doctor}</label>
          <select id="doctor_id" name="doctor_id" required className="input" defaultValue={defaultDoctorId ?? ""}>
            <option value="" disabled>{t.modal.chooseDoctor}</option>
            {doctors.map((d) => (
              <option key={d.id} value={d.id}>{doctorName(d)}{d.specialty ? ` — ${d.specialty}` : ""}</option>
            ))}
          </select>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-[1fr_auto_auto]">
        <div className="col-span-2 sm:col-span-1">
          <label className="label" htmlFor="date">{t.modal.date}</label>
          <input id="date" name="date" type="date" required defaultValue={toYMD(start)} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="start">{t.modal.from}</label>
          <input id="start" name="start" type="time" step={900} required defaultValue={formatTime(start)} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="end">{t.modal.to}</label>
          <input id="end" name="end" type="time" step={900} required defaultValue={formatTime(end)} className="input" />
        </div>
      </div>

      <div>
        <label className="label" htmlFor="description">{t.modal.descriptionOptional}</label>
        <textarea id="description" name="description" rows={3} defaultValue={existing?.description ?? ""} className="input resize-none" />
      </div>

      {!isDoctor && !isAdmin && <p className="rounded-xl bg-brand-50 px-3 py-2 text-xs text-brand-700">{t.modal.requestHint}</p>}

      {result?.error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-600">{result.error}</p>}

      <div className={STICKY_FOOTER}>
        <button type="button" onClick={onClose} className="btn-ghost">{t.modal.cancel}</button>
        <button type="submit" disabled={pending} className="btn-primary">
          {pending ? t.modal.saving : !isDoctor && !isAdmin ? t.modal.sendRequest : t.modal.save}
        </button>
      </div>
    </form>
  );
}

/* ---------------- Details ---------------- */

function Details({ appointment: a, me, onClose, onEdit }: { appointment: Appointment; me: Profile; onClose: () => void; onEdit: (a: Appointment) => void }) {
  // Doctors and admins manage appointments; patients may only edit/cancel future ones.
  const isDoctor = me.role === "doctor" || me.role === "admin";
  const { lang, t } = useI18n();
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const start = new Date(a.starts_at);
  const end = new Date(a.ends_at);
  const isFuture = start > new Date();
  const [note, setNote] = useState("");
  // Patients can change/cancel their own future requests and appointments.
  const isOpen = a.status === "scheduled" || a.status === "pending";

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
        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_BADGE[a.status]}`}>{t.status[a.status]}</span>
      </div>

      <dl className="mt-4 space-y-3 text-sm">
        <Row label={t.modal.time}>{formatDate(start, lang)} · {formatTime(start)} – {formatTime(end)}</Row>
        <Row label={t.modal.doctor}>{doctorName(a.doctor)}{a.doctor?.specialty ? ` (${a.doctor.specialty})` : ""}</Row>
        <Row label={t.modal.patient}>{fullName(a.patient)}</Row>
        {a.description && <Row label={t.modal.description}>{a.description}</Row>}
        {a.doctor_note && <Row label={t.modal.doctorNote}>{a.doctor_note}</Row>}
      </dl>

      {a.status === "pending" && !isDoctor && (
        <p className="mt-4 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800">{t.modal.pendingInfo}</p>
      )}

      {a.status === "pending" && isDoctor && (
        <div className="mt-5">
          <label className="label" htmlFor="doctor_note">{t.modal.noteLabel}</label>
          <textarea
            id="doctor_note"
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t.modal.notePlaceholder}
            className="input resize-none"
          />
          <div className="mt-3 flex justify-end gap-2">
            <button disabled={pending} onClick={() => run(() => respondToRequest(a.id, "declined", note))} className="btn-ghost text-red-600">
              {t.modal.decline}
            </button>
            <button disabled={pending} onClick={() => run(() => respondToRequest(a.id, "approved", note))} className="btn-primary">
              {t.modal.approve}
            </button>
          </div>
        </div>
      )}

      {error && <p className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}

      <div className={`${STICKY_FOOTER} mt-6 flex-wrap`}>
        {isOpen && (isDoctor || isFuture) && (
          <button disabled={pending} onClick={() => onEdit(a)} className="btn-ghost">{t.modal.edit}</button>
        )}
        {isOpen && (isDoctor || isFuture) && (
          <button disabled={pending} onClick={() => run(() => setAppointmentStatus(a.id, "cancelled"))} className="btn-ghost text-red-600">
            {t.modal.cancelAppointment}
          </button>
        )}
        {isDoctor && a.status === "scheduled" && (
          <button disabled={pending} onClick={() => run(() => setAppointmentStatus(a.id, "completed"))} className="btn-primary">
            {t.modal.complete}
          </button>
        )}
        {isDoctor && (a.status === "completed" || a.status === "cancelled") && (
          <button disabled={pending} onClick={() => run(() => setAppointmentStatus(a.id, "scheduled"))} className="btn-ghost">
            {t.modal.reopen}
          </button>
        )}
        {isDoctor && (
          <button
            disabled={pending}
            onClick={() => confirm(t.modal.confirmDelete) && run(() => deleteAppointment(a.id))}
            className="btn-ghost text-red-600"
          >
            {t.modal.delete}
          </button>
        )}
        <button onClick={onClose} className="btn-ghost">{t.modal.close}</button>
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
