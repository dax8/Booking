import Link from "next/link";
import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import { getI18n } from "@/lib/i18n/server";
import { APPOINTMENT_SELECT, type Appointment } from "@/lib/types";
import { STATUS_BADGE, doctorName, fullName } from "@/lib/format";
import { LocalDateTime } from "@/components/local-date";
import { mergeProduct } from "@/lib/content";

export default async function DashboardPage() {
  const profile = (await getCurrentProfile())!;
  const { lang, t } = await getI18n();
  const supabase = await createClient();
  const isDoctor = profile.role === "doctor";
  const isAdmin = profile.role === "admin";

  // Dashboard text: defaults, overridden by what the admin saved.
  const { data: content } = await supabase.from("site_content").select("product").eq("lang", lang).maybeSingle();
  const product = mergeProduct(lang, content?.product);

  let upcomingQuery = supabase
    .from("appointments")
    .select(APPOINTMENT_SELECT)
    .in("status", ["scheduled", "pending"])
    .gte("starts_at", new Date().toISOString())
    .order("starts_at")
    .limit(isAdmin ? 5 : 3);
  // Admin sees everyone's upcoming appointments (RLS allows it).
  if (!isAdmin) upcomingQuery = upcomingQuery.eq(isDoctor ? "doctor_id" : "patient_id", profile.id);
  const { data } = await upcomingQuery;

  const upcoming = (data ?? []) as unknown as Appointment[];

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <section className="card overflow-hidden">
        <div className="bg-gradient-to-br from-brand-500 to-brand-700 p-8 text-white md:p-10">
          <p className="text-sm font-medium uppercase tracking-wider text-brand-100">{product.eyebrow}</p>
          <h1 className="mt-2 text-3xl font-semibold md:text-4xl">{product.title}</h1>
          <p className="mt-4 max-w-2xl text-brand-50/90">{product.intro}</p>
          <Link href="/appointment" className="mt-6 inline-flex rounded-full bg-white px-5 py-2.5 text-sm font-medium text-brand-700 shadow-sm transition hover:bg-brand-50">
            {product.cta}
          </Link>
        </div>

        <div className="grid gap-4 p-6 md:grid-cols-3 md:p-8">
          {product.sections.map((s) => (
            <div key={s.title} className="rounded-2xl bg-slate-50 p-5">
              <h3 className="font-semibold text-slate-900">{s.title}</h3>
              <p className="mt-2 text-sm text-slate-600">{s.body}</p>
            </div>
          ))}
        </div>

        <div className="border-t border-slate-100 p-6 md:p-8">
          <h2 className="font-semibold text-slate-900">{product.stepsTitle}</h2>
          <ol className="mt-4 grid gap-3 md:grid-cols-3">
            {product.steps.map((step, i) => (
              <li key={step} className="flex items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-50 text-sm font-semibold text-brand-600">{i + 1}</span>
                <span className="text-sm text-slate-600">{step}</span>
              </li>
            ))}
          </ol>
          <p className="mt-6 text-xs text-slate-400">{product.disclaimer}</p>
        </div>
      </section>

      <aside className="space-y-6">
        <div className="card p-6">
          <p className="text-sm text-slate-500">{t.dashboard.welcome}</p>
          <p className="text-xl font-semibold text-slate-900">
            {isDoctor ? "Dr. " : ""}{fullName(profile)}
          </p>
          <span className="mt-2 inline-block rounded-full bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700">
            {isAdmin ? t.nav.admin : isDoctor ? `${t.nav.doctor}${profile.specialty ? ` · ${profile.specialty}` : ""}` : t.nav.patientRole}
          </span>
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-slate-900">{t.dashboard.upcoming}</h2>
            <Link href="/appointment" className="text-sm text-brand-600 hover:underline">{t.dashboard.calendar}</Link>
          </div>
          {upcoming.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">{t.dashboard.noUpcoming}</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {upcoming.map((a) => (
                <li key={a.id} className="rounded-2xl bg-slate-50 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-medium text-slate-900">{a.title}</p>
                    {a.status === "pending" && <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${STATUS_BADGE.pending}`}>{t.status.pending}</span>}
                  </div>
                  <p className="text-sm text-slate-500">
                    {isDoctor ? fullName(a.patient) : isAdmin ? `${doctorName(a.doctor)} · ${fullName(a.patient)}` : doctorName(a.doctor)}
                  </p>
                  <p className="mt-1 text-sm text-brand-600"><LocalDateTime iso={a.starts_at} /></p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>
    </div>
  );
}
