import Link from "next/link";
import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import { APPOINTMENT_SELECT, type Appointment, type Profile } from "@/lib/types";
import { ageFrom, formatDate, parseYMD } from "@/lib/date";
import { fullName, initials } from "@/lib/format";
import { ProfileForm } from "./profile-form";
import { HistoryTable } from "./history-table";

type Props = { searchParams: Promise<{ id?: string; q?: string }> };

export default async function PatientPage({ searchParams }: Props) {
  const profile = (await getCurrentProfile())!;
  return profile.role === "doctor"
    ? <DoctorView profile={profile} searchParams={await searchParams} />
    : <PatientView profile={profile} />;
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

/* ---------------- Doctor: list of patients + details ---------------- */

async function DoctorView({ profile, searchParams }: { profile: Profile; searchParams: { id?: string; q?: string } }) {
  const supabase = await createClient();
  const q = searchParams.q?.trim() ?? "";

  let query = supabase.from("profiles").select("*").eq("role", "patient").order("last_name");
  if (q) {
    const safe = q.replace(/[%,()]/g, "");
    query = query.or(`first_name.ilike.%${safe}%,last_name.ilike.%${safe}%,email.ilike.%${safe}%`);
  }
  const { data: patientsData } = await query;
  const patients = (patientsData ?? []) as unknown as Profile[];

  const selected = searchParams.id ? patients.find((p) => p.id === searchParams.id) ?? null : null;

  let history: Appointment[] = [];
  if (selected) {
    const { data } = await supabase
      .from("appointments")
      .select(APPOINTMENT_SELECT)
      .eq("patient_id", selected.id)
      .eq("doctor_id", profile.id)
      .order("starts_at", { ascending: false });
    history = (data ?? []) as unknown as Appointment[];
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold text-brand-600">Pacijenti</h1>
      <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
        <aside className="card flex max-h-[75vh] flex-col p-4">
          <form className="mb-3">
            <input name="q" defaultValue={q} placeholder="Pretraži po imenu ili emailu…" className="input" />
          </form>
          <ul className="-mx-1 flex-1 space-y-1 overflow-y-auto px-1">
            {patients.length === 0 && <li className="p-4 text-center text-sm text-slate-500">Nema pacijenata.</li>}
            {patients.map((p) => {
              const active = p.id === selected?.id;
              return (
                <li key={p.id}>
                  <Link
                    href={`/patient?id=${p.id}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
                    className={`flex items-center gap-3 rounded-2xl p-3 transition ${active ? "bg-brand-50 ring-1 ring-brand-200" : "hover:bg-slate-50"}`}
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-sm font-semibold text-slate-600">{initials(p)}</span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-slate-900">{fullName(p)}</span>
                      <span className="block truncate text-xs text-slate-500">{p.email}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </aside>

        {selected ? (
          <div className="space-y-6">
            <PatientCard patient={selected} total={history.length} />
            <section className="card p-6">
              <h2 className="mb-2 font-semibold text-slate-900">Istorija zakazivanja kod vas</h2>
              <HistoryTable appointments={history} show="patient" />
            </section>
          </div>
        ) : (
          <section className="card p-6">
            <h2 className="mb-1 font-semibold text-slate-900">Moj profil</h2>
            <p className="mb-5 text-sm text-slate-500">Izaberi pacijenta sa leve strane da vidiš njegove podatke i istoriju.</p>
            <ProfileForm profile={profile} />
          </section>
        )}
      </div>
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
