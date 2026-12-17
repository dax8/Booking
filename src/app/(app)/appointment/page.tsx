import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import { addDays, parseYMD, startOfWeek, toYMD } from "@/lib/date";
import { APPOINTMENT_SELECT, type Appointment, type BusySlot, type Profile } from "@/lib/types";
import { AppointmentView } from "./appointment-view";

type Props = { searchParams: Promise<{ week?: string; doctor?: string }> };

export default async function AppointmentPage({ searchParams }: Props) {
  const { week, doctor } = await searchParams;
  const me = (await getCurrentProfile())!;
  const supabase = await createClient();
  const isDoctor = me.role === "doctor";
  const isAdmin = me.role === "admin";

  const weekStart = startOfWeek(parseYMD(week));
  // Pad by a day on each side so the viewer's time zone never cuts events off.
  const from = addDays(weekStart, -1).toISOString();
  const to = addDays(weekStart, 8).toISOString();

  // Bookable doctors (approved + active).
  const { data: doctorsData } = await supabase
    .from("profiles")
    .select("*")
    .eq("role", "doctor")
    .eq("approved", true)
    .eq("active", true)
    .order("last_name");
  const doctors = (doctorsData ?? []) as unknown as Profile[];

  // Patients: selected doctor (busy slots + default in the form).
  // Admin: optional filter by doctor (null = all doctors).
  const selectedDoctorId = isDoctor
    ? null
    : isAdmin
      ? (doctors.some((d) => d.id === doctor) ? doctor! : null)
      : (doctor ?? doctors[0]?.id ?? null);

  let appointmentsQuery = supabase
    .from("appointments")
    .select(APPOINTMENT_SELECT)
    .lt("starts_at", to)
    .gt("ends_at", from)
    .order("starts_at");
  if (isDoctor) appointmentsQuery = appointmentsQuery.eq("doctor_id", me.id);
  else if (isAdmin) { if (selectedDoctorId) appointmentsQuery = appointmentsQuery.eq("doctor_id", selectedDoctorId); }
  else appointmentsQuery = appointmentsQuery.eq("patient_id", me.id);

  const [appointmentsRes, patientsRes] = await Promise.all([
    appointmentsQuery,
    isDoctor || isAdmin
      ? supabase.from("profiles").select("*").eq("role", "patient").eq("active", true).order("last_name")
      : Promise.resolve({ data: [] }),
  ]);

  // For patients: show when the selected doctor is busy (times only).
  let busy: BusySlot[] = [];
  if (!isDoctor && !isAdmin && selectedDoctorId) {
    const { data } = await supabase.rpc("doctor_busy_slots", {
      p_doctor: selectedDoctorId,
      p_from: from,
      p_to: to,
    });
    busy = (data ?? []) as BusySlot[];
  }

  return (
    <AppointmentView
      me={me}
      weekYMD={toYMD(weekStart)}
      appointments={(appointmentsRes.data ?? []) as unknown as Appointment[]}
      doctors={doctors}
      patients={(patientsRes.data ?? []) as unknown as Profile[]}
      busy={busy}
      selectedDoctorId={selectedDoctorId}
    />
  );
}
