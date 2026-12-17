import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import { getI18n } from "@/lib/i18n/server";
import type { Profile, Role } from "@/lib/types";
import { UsersTable } from "./users-table";
import { CreateUserForm } from "./create-user-form";

type Props = { searchParams: Promise<{ q?: string; role?: string }> };

const ROLES: Role[] = ["patient", "doctor", "admin"];

export default async function AdminUsersPage({ searchParams }: Props) {
  const { q = "", role } = await searchParams;
  const me = (await getCurrentProfile())!;
  const { t } = await getI18n();
  const supabase = await createClient();

  // Pending doctors are always shown on top, regardless of filters.
  const { data: pendingData } = await supabase
    .from("profiles")
    .select("*")
    .eq("role", "doctor")
    .eq("approved", false)
    .order("created_at");
  const pending = (pendingData ?? []) as unknown as Profile[];

  let query = supabase.from("profiles").select("*").order("created_at", { ascending: false });
  const roleFilter = ROLES.find((r) => r === role);
  if (roleFilter) query = query.eq("role", roleFilter);
  const search = q.trim().replace(/[%,()]/g, "");
  if (search) query = query.or(`first_name.ilike.%${search}%,last_name.ilike.%${search}%,email.ilike.%${search}%`);
  const { data } = await query;
  const users = (data ?? []) as unknown as Profile[];

  const roleLabel: Record<Role, string> = { patient: t.nav.patientRole, doctor: t.nav.doctor, admin: t.nav.admin };
  const filterHref = (r?: Role) => {
    const sp = new URLSearchParams();
    if (search) sp.set("q", search);
    if (r) sp.set("role", r);
    const s = sp.toString();
    return s ? `/admin?${s}` : "/admin";
  };

  return (
    <div className="space-y-6">
      <CreateUserForm />

      <section className="card p-6">
        <div className="mb-4 flex items-center gap-3">
          <h2 className="font-semibold text-slate-900">{t.admin.pendingSection}</h2>
          {pending.length > 0 && (
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">{pending.length}</span>
          )}
        </div>
        {pending.length === 0 ? (
          <p className="text-sm text-slate-500">{t.admin.noPending}</p>
        ) : (
          <UsersTable users={pending} meId={me.id} compact />
        )}
      </section>

      <section className="card p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold text-slate-900">{t.admin.allUsers}</h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-full bg-slate-50 p-1 ring-1 ring-slate-100">
              {[undefined, ...ROLES].map((r) => (
                <a
                  key={r ?? "all"}
                  href={filterHref(r)}
                  className={`rounded-full px-3 py-1 text-xs font-medium ${
                    roleFilter === r ? "bg-white text-brand-600 shadow-sm" : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {r ? roleLabel[r] : t.admin.filterAll}
                </a>
              ))}
            </div>
            <form>
              {roleFilter && <input type="hidden" name="role" value={roleFilter} />}
              <input name="q" defaultValue={q} placeholder={t.admin.search} className="input w-64 py-2" />
            </form>
          </div>
        </div>
        {users.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">{t.admin.noUsers}</p>
        ) : (
          <UsersTable users={users} meId={me.id} />
        )}
      </section>
    </div>
  );
}
