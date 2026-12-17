"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { getI18n } from "@/lib/i18n/server";
import type { ActionState } from "@/lib/types";

export async function login(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { t } = await getI18n();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) return { error: t.auth.errors.missingCredentials };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: t.auth.errors.wrongCredentials };

  redirect("/dashboard");
}

export async function register(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, t } = await getI18n();
  const first_name = String(formData.get("first_name") ?? "").trim();
  const last_name = String(formData.get("last_name") ?? "").trim();
  const date_of_birth = String(formData.get("date_of_birth") ?? "");
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const is_doctor = formData.get("is_doctor") === "on";
  const specialty = is_doctor ? String(formData.get("specialty") ?? "").trim() : "";

  if (!first_name || !last_name || !email) return { error: t.auth.errors.missingFields };
  if (password.length < 8) return { error: t.auth.errors.shortPassword };

  const origin = (await headers()).get("origin") ?? "";
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      // Read by the handle_new_user() trigger in supabase/schema.sql.
      data: { first_name, last_name, date_of_birth, role: is_doctor ? "doctor" : "patient", specialty, lang },
      emailRedirectTo: `${origin}/auth/callback`,
    },
  });

  if (error) return { error: error.message };

  // Email confirmation is on → no session yet.
  if (!data.session) return { message: t.auth.confirmEmail };

  redirect("/dashboard");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
