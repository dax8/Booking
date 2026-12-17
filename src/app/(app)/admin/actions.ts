"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getI18n } from "@/lib/i18n/server";
import { isLang, type Dict } from "@/lib/i18n/dictionaries";
import type { ActionState, Role } from "@/lib/types";

async function requireAdmin() {
  const me = await getCurrentProfile();
  if (me?.role === "admin" && me.active !== false) return me;
  console.error("[admin] not an admin:", me ? { id: me.id, role: me.role, active: me.active } : "no profile");
  return null;
}

const isDev = process.env.NODE_ENV !== "production";

/** In development, append the technical reason so problems are easy to diagnose. */
function withDetail(message: string, detail?: string) {
  return isDev && detail ? `${message} [${detail}]` : message;
}

function dbError(t: Dict, error: { code?: string; message: string }): ActionState {
  console.error("[admin]", error);
  const detail = `${error.code ?? "?"}: ${error.message}`;
  if (error.code === "42501") return { error: withDetail(t.errors.noPermission, detail) };
  if (error.code === "P0001") return { error: t.errors.selfChange };
  return { error: error.message };
}

/* ---------------- Users ---------------- */

export type UserPatch = { role?: Role; approved?: boolean; active?: boolean };

export async function updateUser(userId: string, patch: UserPatch): Promise<ActionState> {
  const { t } = await getI18n();
  const me = await requireAdmin();
  if (!me) return { error: withDetail(t.errors.noPermission, "current user is not an active admin") };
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

/* ---------------- Create user (no email confirmation) ---------------- */

export type CreateUserState = (ActionState & { created?: { email: string; password: string } }) | undefined;

const ROLES: Role[] = ["patient", "doctor", "admin"];

export async function createUser(_prev: CreateUserState, formData: FormData): Promise<CreateUserState> {
  const { lang, t } = await getI18n();
  const me = await requireAdmin();
  if (!me) return { error: withDetail(t.errors.noPermission, "current user is not an active admin") };

  const admin = createAdminClient();
  if (!admin) return { error: t.admin.missingServiceKey };

  const get = (k: string) => String(formData.get(k) ?? "").trim();
  const first_name = get("first_name");
  const last_name = get("last_name");
  const email = get("email").toLowerCase();
  const password = String(formData.get("password") ?? "");
  const role = ROLES.find((r) => r === get("role")) ?? "patient";
  const specialty = role === "doctor" ? get("specialty") || null : null;
  const date_of_birth = get("date_of_birth") || null;
  const phone = get("phone") || null;

  if (!first_name || !last_name || !email) return { error: t.auth.errors.missingFields };
  if (password.length < 8) return { error: t.auth.errors.shortPassword };

  // email_confirm: true → account is active right away, no confirmation email.
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { first_name, last_name, date_of_birth: date_of_birth ?? "", phone: phone ?? "" },
  });
  if (error || !data.user) {
    console.error("[admin] createUser:", error);
    const exists = error?.code === "email_exists" || /already.*registered/i.test(error?.message ?? "");
    if (exists) return { error: t.admin.emailExists };
    // e.g. "User not allowed" = the key in SUPABASE_SERVICE_ROLE_KEY is not the secret key.
    return { error: withDetail(error?.message || "Auth error", `auth ${error?.status ?? ""} ${error?.code ?? ""}`.trim()) };
  }

  // The sign-up trigger created the profile as a patient; set the chosen role.
  // Users created by an admin are approved immediately.
  const { error: profileError } = await admin
    .from("profiles")
    .update({ role, specialty, approved: true, active: true, first_name, last_name, date_of_birth, phone, lang })
    .eq("id", data.user.id);
  if (profileError) {
    console.error("[admin] profile update:", profileError);
    // Don't leave a half-created account behind.
    await admin.auth.admin.deleteUser(data.user.id);
    return { error: withDetail(profileError.message, `profile ${profileError.code}`) };
  }

  revalidatePath("/admin");
  return { message: t.admin.userCreated, created: { email, password } };
}

/* ---------------- Calendar blocks (holidays, leave) ---------------- */

export type BlockInput = {
  kind: "holiday" | "vacation" | "other";
  title: string;
  doctor_id: string | null; // null = all doctors
  starts_at: string;        // ISO, computed in the browser from local dates
  ends_at: string;
  all_day: boolean;
};

export async function createBlock(input: BlockInput): Promise<ActionState> {
  const { t } = await getI18n();
  const me = await requireAdmin();
  if (!me) return { error: t.errors.noPermission };

  const title = input.title.trim();
  if (!title) return { error: t.errors.titleRequired };
  const start = new Date(input.starts_at);
  const end = new Date(input.ends_at);
  if (isNaN(start.getTime()) || isNaN(end.getTime())) return { error: t.errors.invalidDate };
  if (end <= start) return { error: t.errors.endAfterStart };
  if (!["holiday", "vacation", "other"].includes(input.kind)) return { error: t.errors.noPermission };

  const supabase = await createClient();
  const { error } = await supabase.from("calendar_blocks").insert({
    kind: input.kind,
    title,
    doctor_id: input.doctor_id || null,
    starts_at: start.toISOString(),
    ends_at: end.toISOString(),
    all_day: input.all_day,
    created_by: me.id,
  });
  if (error) return dbError(t, error);

  // Existing appointments are kept, but the admin should know about them.
  let conflicts = supabase
    .from("appointments")
    .select("id", { count: "exact", head: true })
    .in("status", ["pending", "scheduled"])
    .lt("starts_at", end.toISOString())
    .gt("ends_at", start.toISOString());
  if (input.doctor_id) conflicts = conflicts.eq("doctor_id", input.doctor_id);
  const { count } = await conflicts;

  revalidatePath("/", "layout");
  return count
    ? { message: `${t.blocks.created} ${t.blocks.conflicts.replace("{n}", String(count))}` }
    : { message: t.blocks.created };
}

export async function deleteBlock(id: string): Promise<ActionState> {
  const { t } = await getI18n();
  const me = await requireAdmin();
  if (!me) return { error: t.errors.noPermission };

  const supabase = await createClient();
  const { error } = await supabase.from("calendar_blocks").delete().eq("id", id);
  if (error) return dbError(t, error);

  revalidatePath("/", "layout");
  return { message: t.blocks.removed };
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
