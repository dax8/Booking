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

  const weekStart = startOfWeek(parseYMD(week));
  // Pad by a day on each side so the viewer's time zone never cuts events off.
  const from = addDays(weekStart, -1).toISOString();
  const to = addDays(weekStart, 8).toISOString();

  const [appointmentsRes, doctorsRes, patientsRes] = await Promise.all([
    supabase
      .from("appointments")
      .select(APPOINTMENT_SELECT)
      .eq(isDoctor ? "doctor_id" : "patient_id", me.id)
      .lt("starts_at", to)
      .gt("ends_at", from)
      .order("starts_at"),
    supabase.from("profiles").select("*").eq("role", "doctor").order("last_name"),
    isDoctor
      ? supabase.from("profiles").select("*").eq("role", "patient").order("last_name")
      : Promise.resolve({ data: [] }),
  ]);

  const doctors = (doctorsRes.data ?? []) as unknown as Profile[];
  const selectedDoctorId = !isDoctor ? (doctor ?? doctors[0]?.id ?? null) : null;

  // For patients: show when the selected doctor is busy (times only).
  let busy: BusySlot[] = [];
  if (selectedDoctorId) {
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
