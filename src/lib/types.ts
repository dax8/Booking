export type Role = "patient" | "doctor" | "admin";
export type AppointmentStatus = "pending" | "scheduled" | "completed" | "cancelled" | "declined";

export type Profile = {
  id: string;
  role: Role;
  first_name: string;
  last_name: string;
  email: string;
  date_of_birth: string | null;
  phone: string | null;
  specialty: string | null;
  approved: boolean; // doctors wait for admin approval
  active: boolean;   // admin can deactivate accounts
  lang?: "sr" | "en"; // language for emails
  created_at: string;
};

export type PersonRef = Pick<Profile, "id" | "first_name" | "last_name"> & {
  specialty?: string | null;
};

export type Appointment = {
  id: string;
  patient_id: string;
  doctor_id: string;
  title: string;
  description: string | null;
  starts_at: string;
  ends_at: string;
  status: AppointmentStatus;
  doctor_note: string | null;
  created_at: string;
  patient: PersonRef | null;
  doctor: PersonRef | null;
};

export type BusySlot = { starts_at: string; ends_at: string };

export type BlockKind = "holiday" | "vacation" | "other";

/** Admin-defined period when no one can book: holiday (doctor_id null = all doctors) or a doctor's leave. */
export type CalendarBlock = {
  id: string;
  doctor_id: string | null;
  kind: BlockKind;
  title: string;
  starts_at: string;
  ends_at: string;
  all_day: boolean;
  doctor?: PersonRef | null;
};

export const BLOCK_SELECT = "*, doctor:profiles!calendar_blocks_doctor_id_fkey(id, first_name, last_name)";

/** Select string that joins patient + doctor names onto an appointment. */
export const APPOINTMENT_SELECT =
  "*, patient:profiles!appointments_patient_id_fkey(id, first_name, last_name), doctor:profiles!appointments_doctor_id_fkey(id, first_name, last_name, specialty)";

export type ActionState = { error?: string; message?: string } | undefined;
