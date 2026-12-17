import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import { addDays, parseYMD, startOfWeek, toYMD } from "@/lib/date";
import { APPOINTMENT_SELECT, BLOCK_SELECT, type Appointment, type BusySlot, type CalendarBlock, type Profile } from "@/lib/types";
import { AppointmentView, type DayMarker } from "./appointment-view";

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

  // Dots on the mini calendar: every active appointment (times only, light query).
  let markersQuery = supabase
    .from("appointments")
    .select("starts_at, status")
    .in("status", ["pending", "scheduled", "completed"])
    .order("starts_at")
    .limit(5000);
  if (isDoctor) markersQuery = markersQuery.eq("doctor_id", me.id);
  else if (isAdmin) { if (selectedDoctorId) markersQuery = markersQuery.eq("doctor_id", selectedDoctorId); }
  else markersQuery = markersQuery.eq("patient_id", me.id);

  // Doctor's sidebar list: all upcoming appointments, not only this week.
  const upcomingQuery = isDoctor
    ? supabase
        .from("appointments")
        .select(APPOINTMENT_SELECT)
        .eq("doctor_id", me.id)
        .in("status", ["pending", "scheduled"])
        .gte("ends_at", addDays(new Date(), -1).toISOString())
        .order("starts_at")
        .limit(200)
    : Promise.resolve({ data: [] });

  // Holidays (doctor_id null) + leave of the doctor(s) in view. Small table → fetch the recent past and all future.
  let blocksQuery = supabase
    .from("calendar_blocks")
    .select(BLOCK_SELECT)
    .gte("ends_at", addDays(new Date(), -400).toISOString())
    .order("starts_at")
    .limit(1000);
  const blockDoctor = isDoctor ? me.id : selectedDoctorId;
  if (blockDoctor) blocksQuery = blocksQuery.or(`doctor_id.is.null,doctor_id.eq.${blockDoctor}`);
  else if (!isAdmin) blocksQuery = blocksQuery.is("doctor_id", null);

  const [appointmentsRes, patientsRes, markersRes, upcomingRes, blocksRes] = await Promise.all([
    appointmentsQuery,
    isDoctor || isAdmin
      ? supabase.from("profiles").select("*").eq("role", "patient").eq("active", true).order("last_name")
      : Promise.resolve({ data: [] }),
    markersQuery,
    upcomingQuery,
    blocksQuery,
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
      markers={(markersRes.data ?? []) as unknown as DayMarker[]}
      upcoming={(upcomingRes.data ?? []) as unknown as Appointment[]}
      blocks={(blocksRes.data ?? []) as unknown as CalendarBlock[]}
    />
  );
}
