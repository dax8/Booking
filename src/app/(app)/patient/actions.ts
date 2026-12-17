"use server";

import { revalidatePath } from "next/cache";
import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import { getI18n } from "@/lib/i18n/server";
import type { ActionState } from "@/lib/types";

export async function updateProfile(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { t } = await getI18n();
  const profile = await getCurrentProfile();
  if (!profile) return { error: t.errors.notLoggedIn };

  const update: Record<string, string | null> = {
    first_name: String(formData.get("first_name") ?? "").trim(),
    last_name: String(formData.get("last_name") ?? "").trim(),
    date_of_birth: String(formData.get("date_of_birth") ?? "") || null,
    phone: String(formData.get("phone") ?? "").trim() || null,
  };
  if (profile.role === "doctor") {
    update.specialty = String(formData.get("specialty") ?? "").trim() || null;
  }
  if (!update.first_name || !update.last_name) return { error: t.profile.nameRequired };

  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update(update).eq("id", profile.id);
  if (error) return { error: error.message };

  revalidatePath("/", "layout");
  return { message: t.profile.saved };
}
