"use server";

import { revalidatePath } from "next/cache";
import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import type { ActionState, AppointmentStatus } from "@/lib/types";

export type AppointmentInput = {
  title: string;
  description: string;
  starts_at: string; // ISO
  ends_at: string;   // ISO
  doctor_id?: string;
  patient_id?: string;
};

function dbError(error: { code?: string; message: string }): ActionState {
  switch (error.code) {
    case "23P01":
      return { error: "Doktor već ima termin u tom periodu. Izaberi drugo vreme." };
    case "23514":
      return { error: "Kraj termina mora biti posle početka." };
    case "42501":
      return { error: "Nemate dozvolu za ovu akciju." };
    default:
      return { error: error.message };
  }
}

function validate(input: AppointmentInput): string | null {
  if (!input.title?.trim()) return "Unesi naziv termina.";
  const s = new Date(input.starts_at);
  const e = new Date(input.ends_at);
  if (isNaN(s.getTime()) || isNaN(e.getTime())) return "Neispravan datum ili vreme.";
  if (e <= s) return "Kraj termina mora biti posle početka.";
  return null;
}

export async function createAppointment(input: AppointmentInput): Promise<ActionState> {
  const me = await getCurrentProfile();
  if (!me) return { error: "Niste prijavljeni." };

  const invalid = validate(input);
  if (invalid) return { error: invalid };
  if (new Date(input.starts_at) < new Date()) return { error: "Ne možeš zakazati termin u prošlosti." };

  const isDoctor = me.role === "doctor";
  const patient_id = isDoctor ? input.patient_id : me.id;
  const doctor_id = isDoctor ? me.id : input.doctor_id;
  if (!patient_id) return { error: "Izaberi pacijenta." };
  if (!doctor_id) return { error: "Izaberi doktora." };

  const supabase = await createClient();
  const { error } = await supabase.from("appointments").insert({
    title: input.title.trim(),
    description: input.description?.trim() || null,
    starts_at: input.starts_at,
    ends_at: input.ends_at,
    patient_id,
    doctor_id,
  });
  if (error) return dbError(error);

  revalidatePath("/", "layout");
  return { message: "Termin je zakazan." };
}

export async function updateAppointment(id: string, input: AppointmentInput): Promise<ActionState> {
  const invalid = validate(input);
  if (invalid) return { error: invalid };

  const supabase = await createClient();
  const { error } = await supabase
    .from("appointments")
    .update({
      title: input.title.trim(),
      description: input.description?.trim() || null,
      starts_at: input.starts_at,
      ends_at: input.ends_at,
    })
    .eq("id", id);
  if (error) return dbError(error);

  revalidatePath("/", "layout");
  return { message: "Termin je izmenjen." };
}

export async function setAppointmentStatus(id: string, status: AppointmentStatus): Promise<ActionState> {
  const me = await getCurrentProfile();
  if (!me) return { error: "Niste prijavljeni." };
  // Patients may only cancel; doctors can also mark as completed / re-open.
  if (me.role !== "doctor" && status !== "cancelled") return { error: "Nemate dozvolu za ovu akciju." };

  const supabase = await createClient();
  const { error } = await supabase.from("appointments").update({ status }).eq("id", id);
  if (error) return dbError(error);

  revalidatePath("/", "layout");
  return { message: "Status je promenjen." };
}

export async function deleteAppointment(id: string): Promise<ActionState> {
  const supabase = await createClient();
  const { error } = await supabase.from("appointments").delete().eq("id", id);
  if (error) return dbError(error);

  revalidatePath("/", "layout");
  return { message: "Termin je obrisan." };
}
