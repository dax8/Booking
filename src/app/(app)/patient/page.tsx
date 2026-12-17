import { redirect } from "next/navigation";
import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import { APPOINTMENT_SELECT, type Appointment, type Profile } from "@/lib/types";
import { ageFrom, formatDate, parseYMD } from "@/lib/date";
import { fullName, initials } from "@/lib/format";
import { ProfileForm } from "./profile-form";
import { HistoryTable } from "./history-table";

// Patient tab is only for patients; doctors work from the Appointment tab.
export default async function PatientPage() {
  const profile = (await getCurrentProfile())!;
  if (profile.role === "doctor") redirect("/appointment");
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

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold text-brand-600">Moj profil</h1>
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <PatientCard patient={profile} total={history.length} />
        <section className="card p-6">
          <h2 className="mb-5 font-semibold text-slate-900">Lični podaci</h2>
          <ProfileForm profile={profile} />
        </section>
      </div>
      <section className="card p-6">
        <h2 className="mb-2 font-semibold text-slate-900">Istorija zakazivanja</h2>
        <HistoryTable appointments={history} show="doctor" />
      </section>
    </div>
  );
}

function PatientCard({ patient, total }: { patient: Profile; total: number }) {
  const age = ageFrom(patient.date_of_birth);
  const rows: [string, React.ReactNode][] = [
    ["Ime", patient.first_name || "—"],
    ["Prezime", patient.last_name || "—"],
    ["Godine", age !== null ? `${age}` : "—"],
    ["Datum rođenja", patient.date_of_birth ? formatDate(parseYMD(patient.date_of_birth)) : "—"],
    ["Email", patient.email],
    ["Telefon", patient.phone || "—"],
    ["Ukupno termina", `${total}`],
  ];

  return (
    <section className="card p-6">
      <div className="flex items-center gap-4">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-100 text-lg font-semibold text-brand-700">{initials(patient)}</span>
        <div>
          <p className="text-lg font-semibold text-slate-900">{fullName(patient)}</p>
          <p className="text-sm text-slate-500">Pacijent</p>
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
