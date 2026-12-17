import { redirect } from "next/navigation";
import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import { APPOINTMENT_SELECT, type Appointment, type Profile } from "@/lib/types";
import { ageFrom, formatDate, parseYMD } from "@/lib/date";
import { fullName, initials } from "@/lib/format";
import { getI18n } from "@/lib/i18n/server";
import type { Dict, Lang } from "@/lib/i18n/dictionaries";
import { ProfileForm } from "./profile-form";
import { HistoryTable } from "./history-table";

// Patient tab is only for patients; doctors work from the Appointment tab.
export default async function PatientPage() {
  const profile = (await getCurrentProfile())!;
  if (profile.role !== "patient") redirect("/appointment");
  return <PatientView profile={profile} />;
}

/* ---------------- Patient: own profile + history ---------------- */

async function PatientView({ profile }: { profile: Profile }) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("appointments")
    .select(APPOINTMENT_SELECT)
    .eq("patient_id", profile.id)
    .order("starts_at", { ascending: false });
  const history = (data ?? []) as unknown as Appointment[];
  const { lang, t } = await getI18n();

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold text-brand-600">{t.profile.title}</h1>
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <PatientCard patient={profile} total={history.length} t={t} lang={lang} />
        <section className="card p-6">
          <h2 className="mb-5 font-semibold text-slate-900">{t.profile.personalData}</h2>
          <ProfileForm profile={profile} />
        </section>
      </div>
      <section className="card p-6">
        <h2 className="mb-2 font-semibold text-slate-900">{t.history.title}</h2>
        <HistoryTable appointments={history} show="doctor" />
      </section>
    </div>
  );
}

function PatientCard({ patient, total, t, lang }: { patient: Profile; total: number; t: Dict; lang: Lang }) {
  const age = ageFrom(patient.date_of_birth);
  const rows: [string, React.ReactNode][] = [
    [t.profile.firstName, patient.first_name || "—"],
    [t.profile.lastName, patient.last_name || "—"],
    [t.profile.age, age !== null ? `${age}` : "—"],
    [t.profile.dateOfBirth, patient.date_of_birth ? formatDate(parseYMD(patient.date_of_birth), lang) : "—"],
    [t.profile.email, patient.email],
    [t.profile.phone, patient.phone || "—"],
    [t.profile.totalAppointments, `${total}`],
  ];

  return (
    <section className="card p-6">
      <div className="flex items-center gap-4">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-100 text-lg font-semibold text-brand-700">{initials(patient)}</span>
        <div>
          <p className="text-lg font-semibold text-slate-900">{fullName(patient)}</p>
          <p className="text-sm text-slate-500">{t.nav.patientRole}</p>
        </div>
      </div>
      <dl className="mt-6 divide-y divide-slate-100">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 py-2.5 text-sm">
            <dt className="text-slate-500">{k}</dt>
            <dd className="truncate text-right font-medium text-slate-800">{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
