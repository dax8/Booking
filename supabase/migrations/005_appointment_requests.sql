-- =====================================================================
-- 005 — Booking requests: patient requests, doctor approves / declines
--
-- Run AFTER 004_request_statuses.sql (as a separate query).
-- =====================================================================

-- Preferred language for emails (updated when the user switches SR/EN).
alter table public.profiles
  add column if not exists lang text not null default 'sr' check (lang in ('sr', 'en'));
grant update (lang) on public.profiles to authenticated;

-- Optional message from the doctor when approving / declining.
alter table public.appointments add column if not exists doctor_note text;

-- Pending requests also hold the slot; cancelled / declined free it.
alter table public.appointments drop constraint if exists appointments_no_overlap;
alter table public.appointments add constraint appointments_no_overlap exclude using gist (
  doctor_id with =,
  tstzrange(starts_at, ends_at) with &&
) where (status in ('scheduled', 'pending', 'completed'));

create or replace function public.doctor_busy_slots(p_doctor uuid, p_from timestamptz, p_to timestamptz)
returns table (starts_at timestamptz, ends_at timestamptz)
language sql
stable
security definer
set search_path = public
as $$
  select a.starts_at, a.ends_at
  from public.appointments a
  where a.doctor_id = p_doctor
    and a.status in ('scheduled', 'pending', 'completed')
    and a.starts_at < p_to
    and a.ends_at > p_from;
$$;

-- Patients can only create requests (status 'pending'); doctors/admins create confirmed appointments.
drop policy if exists "appointments_insert" on public.appointments;
create policy "appointments_insert" on public.appointments
  for insert to authenticated
  with check (
    public.is_active()
    and public.is_doctor(doctor_id)
    and (patient_id = auth.uid() or doctor_id = auth.uid() or public.is_admin())
    and (status = 'pending' or public.is_doctor() or public.is_admin())
  );

-- Patients may only cancel; changing the time sends it back to the doctor for approval.
create or replace function public.guard_appointment_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.is_doctor() or public.is_admin() then
    return new;
  end if;

  if new.status is distinct from old.status and new.status <> 'cancelled' then
    raise exception 'Patients can only cancel appointments' using errcode = '42501';
  end if;
  if new.doctor_id is distinct from old.doctor_id or new.patient_id is distinct from old.patient_id then
    raise exception 'Patients cannot move appointments to someone else' using errcode = '42501';
  end if;
  new.doctor_note := old.doctor_note;
  if new.status <> 'cancelled'
     and (new.starts_at is distinct from old.starts_at or new.ends_at is distinct from old.ends_at) then
    new.status := 'pending';
  end if;
  return new;
end;
$$;

drop trigger if exists appointments_guard_update on public.appointments;
create trigger appointments_guard_update
  before update on public.appointments
  for each row execute function public.guard_appointment_update();

-- New sign-ups also store their language (for emails).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  wants_doctor boolean := coalesce(new.raw_user_meta_data ->> 'role' = 'doctor', false);
  user_lang text := case when new.raw_user_meta_data ->> 'lang' = 'en' then 'en' else 'sr' end;
begin
  insert into public.profiles (id, email, first_name, last_name, date_of_birth, phone, role, specialty, approved, lang)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'first_name', ''),
    coalesce(new.raw_user_meta_data ->> 'last_name', ''),
    nullif(new.raw_user_meta_data ->> 'date_of_birth', '')::date,
    nullif(new.raw_user_meta_data ->> 'phone', ''),
    (case when wants_doctor then 'doctor' else 'patient' end)::public.user_role,
    nullif(new.raw_user_meta_data ->> 'specialty', ''),
    not wants_doctor,
    user_lang
  );
  return new;
end;
$$;
