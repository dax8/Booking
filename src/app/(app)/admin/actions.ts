"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import { getI18n } from "@/lib/i18n/server";
import { isLang, type Dict } from "@/lib/i18n/dictionaries";
import type { ActionState, Role } from "@/lib/types";

async function requireAdmin() {
  const me = await getCurrentProfile();
  return me?.role === "admin" && me.active ? me : null;
}

function dbError(t: Dict, error: { code?: string; message: string }): ActionState {
  if (error.code === "42501") return { error: t.errors.noPermission };
  if (error.code === "P0001") return { error: t.errors.selfChange };
  return { error: error.message };
}

/* ---------------- Users ---------------- */

export type UserPatch = { role?: Role; approved?: boolean; active?: boolean };

export async function updateUser(userId: string, patch: UserPatch): Promise<ActionState> {
  const { t } = await getI18n();
  const me = await requireAdmin();
  if (!me) return { error: t.errors.noPermission };
  if (userId === me.id && (patch.role || patch.active !== undefined)) return { error: t.errors.selfChange };

  const supabase = await createClient();
  // Runs as a security-definer function that re-checks admin rights in the database.
  const { error } = await supabase.rpc("admin_update_user", {
    p_user: userId,
    p_role: patch.role ?? null,
    p_approved: patch.approved ?? null,
    p_active: patch.active ?? null,
  });
  if (error) return dbError(t, error);

  revalidatePath("/admin");
  return { message: t.admin.saved };
}

/* ---------------- Dashboard content ---------------- */

export async function saveContent(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { t } = await getI18n();
  const me = await requireAdmin();
  if (!me) return { error: t.errors.noPermission };

  const lang = formData.get("lang");
  if (!isLang(lang)) return { error: t.errors.noPermission };

  const get = (k: string) => String(formData.get(k) ?? "").trim();
  const product: Dict["product"] = {
    eyebrow: get("eyebrow"),
    title: get("title"),
    intro: get("intro"),
    sections: [0, 1, 2].map((i) => ({ title: get(`section_title_${i}`), body: get(`section_body_${i}`) })),
    stepsTitle: get("stepsTitle"),
    steps: [0, 1, 2].map((i) => get(`step_${i}`)),
    cta: get("cta"),
    disclaimer: get("disclaimer"),
  };

  const supabase = await createClient();
  const { error } = await supabase
    .from("site_content")
    .upsert({ lang, product, updated_at: new Date().toISOString(), updated_by: me.id });
  if (error) return dbError(t, error);

  revalidatePath("/", "layout");
  redirect(`/admin/content?lang=${lang}&status=saved`);
}

export async function resetContent(lang: string): Promise<ActionState> {
  const { t } = await getI18n();
  const me = await requireAdmin();
  if (!me || !isLang(lang)) return { error: t.errors.noPermission };

  // Empty object → Dashboard falls back to the default texts.
  const supabase = await createClient();
  const { error } = await supabase
    .from("site_content")
    .upsert({ lang, product: {}, updated_at: new Date().toISOString(), updated_by: me.id });
  if (error) return dbError(t, error);

  revalidatePath("/", "layout");
  redirect(`/admin/content?lang=${lang}&status=reset`);
}
