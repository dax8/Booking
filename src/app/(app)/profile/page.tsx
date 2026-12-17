import { redirect } from "next/navigation";
import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import { doctorName, fullName, initials } from "@/lib/format";
import { getI18n } from "@/lib/i18n/server";
import { ProfileForm } from "../patient/profile-form";

// Profile for doctors and admins. Patients edit theirs in the Patient tab.
export default async function ProfilePage() {
  const profile = (await getCurrentProfile())!;
  if (profile.role === "patient") redirect("/patient");
  const isDoctor = profile.role === "doctor";

  const { t } = await getI18n();
  const supabase = await createClient();
  const nowIso = new Date().toISOString();
  const count = (q: PromiseLike<{ count: number | null }>) => q.then((r) => r.count ?? 0);
  const base = () =>
    supabase.from("appointments").select("id", { count: "exact", head: true }).eq("doctor_id", profile.id);

  const [upcoming, completed, total] = await Promise.all([
    count(base().eq("status", "scheduled").gte("starts_at", nowIso)),
    count(base().eq("status", "completed")),
    count(base().neq("status", "cancelled")),
  ]);

  const stats = [
    { label: t.profile.upcomingAppointments, value: upcoming },
    { label: t.profile.completedAppointments, value: completed },
    { label: t.profile.totalAppointments, value: total },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold text-brand-600">{t.profile.title}</h1>

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <section className="card p-6">
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-100 text-lg font-semibold text-brand-700">
              {initials(profile)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-lg font-semibold text-slate-900">{isDoctor ? doctorName(profile) : fullName(profile)}</p>
              <p className="truncate text-sm text-brand-600">{isDoctor ? profile.specialty || t.nav.doctor : t.nav.admin}</p>
            </div>
          </div>
          <p className="mt-4 truncate text-sm text-slate-500">{profile.email}</p>

          {isDoctor && (
          <dl className="mt-6 grid gap-3">
            {stats.map((s) => (
              <div key={s.label} className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3">
                <dt className="text-sm text-slate-500">{s.label}</dt>
                <dd className="text-lg font-semibold text-slate-900">{s.value}</dd>
              </div>
            ))}
          </dl>
          )}
        </section>

        <section className="card p-6">
          <h2 className="mb-1 font-semibold text-slate-900">{t.profile.personalData}</h2>
          {isDoctor && <p className="mb-5 text-sm text-slate-500">{t.profile.doctorHint}</p>}
          <ProfileForm profile={profile} />
        </section>
      </div>
    </div>
  );
}
