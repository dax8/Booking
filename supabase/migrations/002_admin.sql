-- =====================================================================
-- 002 — Admin role, doctor approval, deactivating users, editable content
--
-- Run in Supabase → SQL Editor AFTER supabase/schema.sql.
-- Safe on an existing database (keeps all users and appointments).
--
-- Then make yourself admin (run separately, after this file):
--   update public.profiles set role = 'admin', approved = true where email = 'tvoj@email.com';
-- =====================================================================

-- ---------- Admin role + status columns ----------
alter type public.user_role add value if not exists 'admin';

alter table public.profiles
  add column if not exists approved boolean not null default true,  -- doctors wait for admin approval
  add column if not exists active   boolean not null default true;  -- admin can deactivate accounts

-- NOTE: 'admin' is compared as text (role::text = 'admin') because a new enum
-- value can't be used in the same transaction that adds it.

-- ---------- Helpers ----------
create or replace function public.is_admin(uid uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.profiles where id = uid and role::text = 'admin' and active);
$$;

-- Only approved, active doctors count as doctors.
create or replace function public.is_doctor(uid uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.profiles where id = uid and role = 'doctor' and approved and active);
$$;

create or replace function public.is_active(uid uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.profiles where id = uid and active);
$$;

-- New sign-ups: patients are approved right away; doctors wait for an admin.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  wants_doctor boolean := coalesce(new.raw_user_meta_data ->> 'role' = 'doctor', false);
begin
  insert into public.profiles (id, email, first_name, last_name, date_of_birth, phone, role, specialty, approved)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'first_name', ''),
    coalesce(new.raw_user_meta_data ->> 'last_name', ''),
    nullif(new.raw_user_meta_data ->> 'date_of_birth', '')::date,
    nullif(new.raw_user_meta_data ->> 'phone', ''),
    (case when wants_doctor then 'doctor' else 'patient' end)::public.user_role,
    nullif(new.raw_user_meta_data ->> 'specialty', ''),
    not wants_doctor
  );
  return new;
end;
$$;

-- Admin changes another user's role / approval / active flag.
-- Users can't do this themselves (they can only update their own name, phone…).
create or replace function public.admin_update_user(
  p_user uuid,
  p_role text default null,
  p_approved boolean default null,
  p_active boolean default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can do this' using errcode = '42501';
  end if;
  if p_user = auth.uid() and (p_role is not null or p_active is not null) then
    raise exception 'You cannot change your own role or status' using errcode = 'P0001';
  end if;
  if p_role is not null and p_role not in ('patient', 'doctor', 'admin') then
    raise exception 'Invalid role %', p_role using errcode = '22023';
  end if;

  update public.profiles
  set role     = coalesce(p_role::public.user_role, role),
      -- Setting a role by hand counts as approval.
      approved = case when p_role is not null then true else coalesce(p_approved, approved) end,
      active   = coalesce(p_active, active)
  where id = p_user;
end;
$$;

-- ---------- Policies (replace the ones from schema.sql) ----------
drop policy if exists "profiles_select" on public.profiles;
create policy "profiles_select" on public.profiles
  for select to authenticated
  using (
    id = auth.uid()
    or (role = 'doctor' and approved and active)  -- patients see bookable doctors
    or public.is_doctor()                         -- doctors see patients
    or public.is_admin()                          -- admins see everyone
  );

drop policy if exists "appointments_select" on public.appointments;
create policy "appointments_select" on public.appointments
  for select to authenticated
  using (patient_id = auth.uid() or doctor_id = auth.uid() or public.is_admin());

drop policy if exists "appointments_insert" on public.appointments;
create policy "appointments_insert" on public.appointments
  for insert to authenticated
  with check (
    public.is_active()
    and public.is_doctor(doctor_id)
    and (patient_id = auth.uid() or doctor_id = auth.uid() or public.is_admin())
  );

drop policy if exists "appointments_update" on public.appointments;
create policy "appointments_update" on public.appointments
  for update to authenticated
  using (public.is_active() and (patient_id = auth.uid() or doctor_id = auth.uid() or public.is_admin()))
  with check (patient_id = auth.uid() or doctor_id = auth.uid() or public.is_admin());

drop policy if exists "appointments_delete" on public.appointments;
create policy "appointments_delete" on public.appointments
  for delete to authenticated
  using (doctor_id = auth.uid() or public.is_admin());

-- ---------- Editable Dashboard content (per language) ----------
create table if not exists public.site_content (
  lang       text primary key check (lang in ('sr', 'en')),
  product    jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null
);

alter table public.site_content enable row level security;

drop policy if exists "site_content_select" on public.site_content;
create policy "site_content_select" on public.site_content
  for select to authenticated using (true);

drop policy if exists "site_content_insert" on public.site_content;
create policy "site_content_insert" on public.site_content
  for insert to authenticated with check (public.is_admin());

drop policy if exists "site_content_update" on public.site_content;
create policy "site_content_update" on public.site_content
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------- Privileges ----------
grant select, insert, update on public.site_content to authenticated;
grant execute on function public.is_admin(uuid) to authenticated;
grant execute on function public.is_active(uuid) to authenticated;
grant execute on function public.admin_update_user(uuid, text, boolean, boolean) to authenticated;
