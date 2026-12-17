-- =====================================================================
-- 006 — Calendar blocks: public holidays (all doctors) and doctor leave
--
-- Run in Supabase → SQL Editor after 005. Safe to run more than once.
-- =====================================================================

create table if not exists public.calendar_blocks (
  id         uuid primary key default gen_random_uuid(),
  doctor_id  uuid references public.profiles (id) on delete cascade,  -- null = every doctor (e.g. public holiday)
  kind       text not null default 'holiday' check (kind in ('holiday', 'vacation', 'other')),
  title      text not null,
  starts_at  timestamptz not null,
  ends_at    timestamptz not null,
  all_day    boolean not null default true,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint calendar_blocks_valid_range check (ends_at > starts_at)
);

create index if not exists calendar_blocks_range_idx on public.calendar_blocks (starts_at, ends_at);
create index if not exists calendar_blocks_doctor_idx on public.calendar_blocks (doctor_id);

alter table public.calendar_blocks enable row level security;

-- Everyone signed in can see blocks (patients need to know when a doctor is away).
drop policy if exists "calendar_blocks_select" on public.calendar_blocks;
create policy "calendar_blocks_select" on public.calendar_blocks
  for select to authenticated using (true);

-- Only admins create / change / remove them.
drop policy if exists "calendar_blocks_insert" on public.calendar_blocks;
create policy "calendar_blocks_insert" on public.calendar_blocks
  for insert to authenticated with check (public.is_admin());

drop policy if exists "calendar_blocks_update" on public.calendar_blocks;
create policy "calendar_blocks_update" on public.calendar_blocks
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "calendar_blocks_delete" on public.calendar_blocks;
create policy "calendar_blocks_delete" on public.calendar_blocks
  for delete to authenticated using (public.is_admin());

grant select, insert, update, delete on public.calendar_blocks to authenticated;
grant all on public.calendar_blocks to service_role;

-- No new or moved appointment may fall into a blocked period.
-- (Approving a request that already existed before the block is still allowed —
--  the admin sees those conflicts when creating the block.)
create or replace function public.check_calendar_block()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  block_title text;
begin
  if new.status not in ('pending', 'scheduled') then
    return new;
  end if;
  if tg_op = 'UPDATE'
     and new.starts_at = old.starts_at and new.ends_at = old.ends_at
     and new.doctor_id = old.doctor_id
     and old.status in ('pending', 'scheduled') then
    return new;
  end if;

  select b.title into block_title
  from public.calendar_blocks b
  where (b.doctor_id is null or b.doctor_id = new.doctor_id)
    and b.starts_at < new.ends_at
    and b.ends_at > new.starts_at
  limit 1;

  if block_title is not null then
    raise exception '%', block_title using errcode = 'PM001';
  end if;
  return new;
end;
$$;

drop trigger if exists appointments_check_block on public.appointments;
create trigger appointments_check_block
  before insert or update on public.appointments
  for each row execute function public.check_calendar_block();
