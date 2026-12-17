-- =====================================================================
-- Booking app — Supabase schema
-- Run in Supabase Dashboard → SQL Editor (once, on an empty project),
-- then run every file in supabase/migrations/ in order (002_admin.sql, …).
-- =====================================================================

create extension if not exists btree_gist;

-- ---------- Types ----------
create type public.user_role as enum ('patient', 'doctor');
create type public.appointment_status as enum ('scheduled', 'completed', 'cancelled');

-- ---------- Profiles (1:1 with auth.users) ----------
create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  role          public.user_role not null default 'patient',
  first_name    text not null default '',
  last_name     text not null default '',
  email         text not null,
  date_of_birth date,
  phone         text,
  specialty     text,              -- only for doctors, e.g. 'Pedijatar'
  created_at    timestamptz not null default now()
);

-- ---------- Appointments ----------
create table public.appointments (
  id          uuid primary key default gen_random_uuid(),
  patient_id  uuid not null references public.profiles (id) on delete cascade,
  doctor_id   uuid not null references public.profiles (id) on delete cascade,
  title       text not null,
  description text,
  starts_at   timestamptz not null,
  ends_at     timestamptz not null,
  status      public.appointment_status not null default 'scheduled',
  created_at  timestamptz not null default now(),
  constraint appointments_valid_range check (ends_at > starts_at),
  -- A doctor can't have two active appointments that overlap.
  constraint appointments_no_overlap exclude using gist (
    doctor_id with =,
    tstzrange(starts_at, ends_at) with &&
  ) where (status <> 'cancelled')
);

create index appointments_patient_idx on public.appointments (patient_id, starts_at);
create index appointments_doctor_idx  on public.appointments (doctor_id, starts_at);

-- ---------- Helpers ----------
-- security definer so RLS policies can check the role without recursion.
create or replace function public.is_doctor(uid uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.profiles where id = uid and role = 'doctor');
$$;

-- Role comes from the sign-up form ("I'm registering as a doctor" checkbox).
-- Doctors can also be set manually:
--   update public.profiles set role = 'doctor', specialty = 'Pedijatar' where email = '...';
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, first_name, last_name, date_of_birth, phone, role, specialty)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'first_name', ''),
    coalesce(new.raw_user_meta_data ->> 'last_name', ''),
    nullif(new.raw_user_meta_data ->> 'date_of_birth', '')::date,
    nullif(new.raw_user_meta_data ->> 'phone', ''),
    case when new.raw_user_meta_data ->> 'role' = 'doctor' then 'doctor'::public.user_role else 'patient'::public.user_role end,
    nullif(new.raw_user_meta_data ->> 'specialty', '')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Busy slots of a doctor (times only, no patient data) so patients can
-- see when a doctor is unavailable without seeing other patients.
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
    and a.status <> 'cancelled'
    and a.starts_at < p_to
    and a.ends_at > p_from;
$$;

-- ---------- Row Level Security ----------
alter table public.profiles enable row level security;
alter table public.appointments enable row level security;

-- Profiles: everyone sees own profile and all doctors; doctors see everyone.
create policy "profiles_select" on public.profiles
  for select to authenticated
  using (id = auth.uid() or role = 'doctor' or public.is_doctor());

create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- Users may edit only these columns (not role / email).
revoke update on public.profiles from authenticated;
grant update (first_name, last_name, date_of_birth, phone, specialty) on public.profiles to authenticated;

-- Appointments: visible to the patient and the doctor involved.
create policy "appointments_select" on public.appointments
  for select to authenticated
  using (patient_id = auth.uid() or doctor_id = auth.uid());

-- Patients book for themselves with a doctor; doctors book for any patient with themselves.
create policy "appointments_insert" on public.appointments
  for insert to authenticated
  with check (
    (patient_id = auth.uid() and public.is_doctor(doctor_id))
    or (doctor_id = auth.uid() and public.is_doctor())
  );

create policy "appointments_update" on public.appointments
  for update to authenticated
  using (patient_id = auth.uid() or doctor_id = auth.uid())
  with check (patient_id = auth.uid() or doctor_id = auth.uid());

create policy "appointments_delete" on public.appointments
  for delete to authenticated
  using (doctor_id = auth.uid());

-- ---------- Privileges ----------
-- Newer Supabase projects don't expose new tables to the API automatically.
grant usage on schema public to authenticated;
grant select on public.profiles to authenticated;
grant select, insert, update, delete on public.appointments to authenticated;
grant execute on function public.is_doctor(uuid) to authenticated;
grant execute on function public.doctor_busy_slots(uuid, timestamptz, timestamptz) to authenticated;

-- ---------- Backfill profiles ----------
-- Creates profiles for users who signed up before this schema existed.
-- Safe to run again at any time.
insert into public.profiles (id, email, first_name, last_name, date_of_birth)
select
  id,
  email,
  coalesce(raw_user_meta_data ->> 'first_name', ''),
  coalesce(raw_user_meta_data ->> 'last_name', ''),
  nullif(raw_user_meta_data ->> 'date_of_birth', '')::date
from auth.users
on conflict (id) do nothing;
