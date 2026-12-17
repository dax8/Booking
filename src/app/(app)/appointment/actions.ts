"use server";

import { revalidatePath } from "next/cache";
import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import { getI18n } from "@/lib/i18n/server";
import type { Dict } from "@/lib/i18n/dictionaries";
import type { ActionState, AppointmentStatus } from "@/lib/types";
import {
  EMAIL_APPOINTMENT_SELECT, emailDoctorRequest, emailPatientDecision, type EmailAppointment,
} from "@/lib/email";

export type AppointmentInput = {
  title: string;
  description: string;
  starts_at: string; // ISO
  ends_at: string;   // ISO
  doctor_id?: string;
  patient_id?: string;
};

function dbError(t: Dict, error: { code?: string; message: string }): ActionState {
  switch (error.code) {
    case "23P01":
      return { error: t.errors.overlap };
    case "23514":
      return { error: t.errors.endAfterStart };
    case "42501":
      return { error: t.errors.noPermission };
    case "PM001": // calendar_blocks trigger: message is the block's title
      return { error: `${t.errors.blocked}: ${error.message}` };
    default:
      return { error: error.message };
  }
}

function validate(t: Dict, input: AppointmentInput): string | null {
  if (!input.title?.trim()) return t.errors.titleRequired;
  const s = new Date(input.starts_at);
  const e = new Date(input.ends_at);
  if (isNaN(s.getTime()) || isNaN(e.getTime())) return t.errors.invalidDate;
  if (e <= s) return t.errors.endAfterStart;
  return null;
}

async function loadForEmail(id: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("appointments").select(EMAIL_APPOINTMENT_SELECT).eq("id", id).single();
  return data as unknown as EmailAppointment | null;
}

export async function createAppointment(input: AppointmentInput): Promise<ActionState> {
  const { t } = await getI18n();
  const me = await getCurrentProfile();
  if (!me) return { error: t.errors.notLoggedIn };

  const invalid = validate(t, input);
  if (invalid) return { error: invalid };
  if (new Date(input.starts_at) < new Date()) return { error: t.errors.pastDate };

  const isDoctor = me.role === "doctor";
  const isAdmin = me.role === "admin";
  const isPatient = !isDoctor && !isAdmin;
  const patient_id = isPatient ? me.id : input.patient_id;
  const doctor_id = isDoctor ? me.id : input.doctor_id;
  if (!patient_id) return { error: t.errors.choosePatient };
  if (!doctor_id) return { error: t.errors.chooseDoctor };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("appointments")
    .insert({
      title: input.title.trim(),
      description: input.description?.trim() || null,
      starts_at: input.starts_at,
      ends_at: input.ends_at,
      patient_id,
      doctor_id,
      // Patients send a request; doctors/admins book a confirmed appointment.
      status: isPatient ? "pending" : "scheduled",
    })
    .select("id")
    .single();
  if (error) return dbError(t, error);

  if (isPatient && data) {
    const appt = await loadForEmail(data.id);
    if (appt) await emailDoctorRequest(appt, "new");
  }

  revalidatePath("/", "layout");
  return { message: isPatient ? t.messages.requestSent : t.messages.booked };
}

export async function updateAppointment(id: string, input: AppointmentInput): Promise<ActionState> {
  const { t } = await getI18n();
  const me = await getCurrentProfile();
  if (!me) return { error: t.errors.notLoggedIn };
  const invalid = validate(t, input);
  if (invalid) return { error: invalid };

  const supabase = await createClient();
  const { data: before } = await supabase.from("appointments").select("starts_at, ends_at").eq("id", id).single();

  const { error } = await supabase
    .from("appointments")
    .update({
      title: input.title.trim(),
      description: input.description?.trim() || null,
      starts_at: input.starts_at,
      ends_at: input.ends_at,
    })
    .eq("id", id);
  if (error) return dbError(t, error);

  // A patient who changes the time sends it back to the doctor (DB sets status = pending).
  const timeChanged =
    before &&
    (new Date(before.starts_at).getTime() !== new Date(input.starts_at).getTime() ||
      new Date(before.ends_at).getTime() !== new Date(input.ends_at).getTime());
  if (me.role === "patient" && timeChanged) {
    const appt = await loadForEmail(id);
    if (appt) await emailDoctorRequest(appt, "reschedule");
  }

  revalidatePath("/", "layout");
  return { message: me.role === "patient" && timeChanged ? t.messages.requestSent : t.messages.updated };
}

/** Doctor/admin answers a patient's request; the patient gets an email. */
export async function respondToRequest(id: string, decision: "approved" | "declined", note: string): Promise<ActionState> {
  const { t } = await getI18n();
  const me = await getCurrentProfile();
  if (!me) return { error: t.errors.notLoggedIn };
  if (me.role === "patient") return { error: t.errors.noPermission };

  const supabase = await createClient();
  const { error } = await supabase
    .from("appointments")
    .update({ status: decision === "approved" ? "scheduled" : "declined", doctor_note: note.trim() || null })
    .eq("id", id)
    .eq("status", "pending");
  if (error) return dbError(t, error);

  const appt = await loadForEmail(id);
  if (appt) await emailPatientDecision(appt, decision);

  revalidatePath("/", "layout");
  return { message: decision === "approved" ? t.messages.approved : t.messages.declined };
}

export async function setAppointmentStatus(id: string, status: AppointmentStatus): Promise<ActionState> {
  const { t } = await getI18n();
  const me = await getCurrentProfile();
  if (!me) return { error: t.errors.notLoggedIn };
  // Patients may only cancel; doctors and admins can also mark as completed / re-open.
  if (me.role === "patient" && status !== "cancelled") return { error: t.errors.noPermission };

  const supabase = await createClient();
  const { error } = await supabase.from("appointments").update({ status }).eq("id", id);
  if (error) return dbError(t, error);

  revalidatePath("/", "layout");
  return { message: t.messages.statusChanged };
}

export async function deleteAppointment(id: string): Promise<ActionState> {
  const { t } = await getI18n();
  const supabase = await createClient();
  const { error } = await supabase.from("appointments").delete().eq("id", id);
  if (error) return dbError(t, error);

  revalidatePath("/", "layout");
  return { message: t.messages.deleted };
}
