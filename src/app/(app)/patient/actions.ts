"use server";

import { revalidatePath } from "next/cache";
import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import type { ActionState } from "@/lib/types";

export async function updateProfile(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const profile = await getCurrentProfile();
  if (!profile) return { error: "Niste prijavljeni." };

  const update: Record<string, string | null> = {
    first_name: String(formData.get("first_name") ?? "").trim(),
    last_name: String(formData.get("last_name") ?? "").trim(),
    date_of_birth: String(formData.get("date_of_birth") ?? "") || null,
    phone: String(formData.get("phone") ?? "").trim() || null,
  };
  if (profile.role === "doctor") {
    update.specialty = String(formData.get("specialty") ?? "").trim() || null;
  }
  if (!update.first_name || !update.last_name) return { error: "Ime i prezime su obavezni." };

  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update(update).eq("id", profile.id);
  if (error) return { error: error.message };

  revalidatePath("/", "layout");
  return { message: "Profil je sačuvan." };
}
