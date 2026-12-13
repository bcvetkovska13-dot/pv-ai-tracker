-- =====================================================================
-- PV-AI Tracker – 001: schema, triggers and Row Level Security
-- Run once in the Supabase SQL Editor.
--
-- Security model (option A, trigger-based):
--   * RLS decides WHICH ROWS a user can touch.
--   * BEFORE triggers decide WHICH COLUMNS a non-manager may change
--     (status, manager_comment, role), because RLS works per row only.
--   * Requests from the app run as the database roles "authenticated"
--     or "anon"; those are checked. Changes made by hand in the Supabase
--     dashboard / SQL editor (role "postgres") are allowed, so the
--     manager role and the sample data can be set there.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Tables
-- ---------------------------------------------------------------------
create table if not exists public.departments (
  id   uuid primary key default gen_random_uuid(),
  name text not null unique
);

create table if not exists public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  full_name     text not null default '',
  department_id uuid references public.departments (id),
  role          text not null default 'employee' check (role in ('employee', 'manager')),
  created_at    timestamptz not null default now()
);

create table if not exists public.use_cases (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title                text not null check (length(trim(title)) > 0),
  problem              text not null check (length(trim(problem)) > 0),
  ai_tool              text not null check (ai_tool in ('ChatGPT', 'Claude', 'Copilot', 'Gemini', 'Other')),
  department_id        uuid not null references public.departments (id),
  hours_saved_per_week numeric not null default 0 check (hours_saved_per_week >= 0),
  status               text not null default 'Idea' check (status in ('Idea', 'Testing', 'In use', 'Rejected')),
  manager_comment      text,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

create index if not exists use_cases_user_id_idx       on public.use_cases (user_id);
create index if not exists use_cases_department_id_idx on public.use_cases (department_id);
create index if not exists use_cases_status_idx        on public.use_cases (status);

-- Departments of the pharmacovigilance consultation corner
insert into public.departments (name) values
  ('Patient consultations'),
  ('Healthcare professional consultations'),
  ('Report assessment'),
  ('Education and awareness'),
  ('Supervision and quality')
on conflict (name) do nothing;

-- ---------------------------------------------------------------------
-- 2. Helper functions
-- ---------------------------------------------------------------------

-- True when the request comes from the app (not from the dashboard / SQL editor).
create or replace function public.is_app_request()
returns boolean
language sql
stable
as $$
  select current_user in ('authenticated', 'anon');
$$;

-- True when the logged-in user is a manager.
-- SECURITY DEFINER so it can read profiles without hitting RLS recursion.
create or replace function public.is_manager()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'manager'
  );
$$;

-- ---------------------------------------------------------------------
-- 3. New sign-up -> profile (always role 'employee')
-- ---------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  dept uuid;
begin
  begin
    dept := nullif(new.raw_user_meta_data ->> 'department_id', '')::uuid;
  exception when others then
    dept := null;
  end;

  insert into public.profiles (id, full_name, department_id, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    dept,
    'employee'                      -- never taken from user input
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- 4. Protect profiles.role (nobody can change a role from the app)
-- ---------------------------------------------------------------------
create or replace function public.protect_profile_columns()
returns trigger
language plpgsql
as $$
begin
  if public.is_app_request() then
    if new.role is distinct from old.role then
      raise exception 'You cannot change a role. Roles are set by an administrator.';
    end if;
    if new.id is distinct from old.id then
      raise exception 'You cannot change a profile id.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_protect_columns on public.profiles;
create trigger profiles_protect_columns
  before update on public.profiles
  for each row execute function public.protect_profile_columns();

-- ---------------------------------------------------------------------
-- 5. Protect use_cases.status / manager_comment, keep updated_at fresh
-- ---------------------------------------------------------------------
create or replace function public.use_cases_before_insert()
returns trigger
language plpgsql
as $$
begin
  if public.is_app_request() then
    -- Every new use case starts as an Idea without a manager comment.
    new.status := 'Idea';
    new.manager_comment := null;
    new.created_at := now();
  end if;
  new.updated_at := coalesce(new.created_at, now());
  return new;
end;
$$;

drop trigger if exists use_cases_before_insert on public.use_cases;
create trigger use_cases_before_insert
  before insert on public.use_cases
  for each row execute function public.use_cases_before_insert();

create or replace function public.use_cases_before_update()
returns trigger
language plpgsql
as $$
begin
  if public.is_app_request() then
    -- Nobody can move a use case to another author or change its creation time.
    if new.user_id is distinct from old.user_id or new.created_at is distinct from old.created_at then
      raise exception 'You cannot change the author or creation date of a use case.';
    end if;

    if not public.is_manager() then
      -- Employees: status and manager comment are read-only.
      if new.status is distinct from old.status
         or new.manager_comment is distinct from old.manager_comment then
        raise exception 'Only a manager can change the status or the manager comment.';
      end if;
    elsif old.user_id <> auth.uid() then
      -- Managers on someone else's use case: only status and comment may change.
      if new.title                is distinct from old.title
         or new.problem              is distinct from old.problem
         or new.ai_tool              is distinct from old.ai_tool
         or new.department_id        is distinct from old.department_id
         or new.hours_saved_per_week is distinct from old.hours_saved_per_week then
        raise exception 'Managers can only change the status and comment of other users'' use cases.';
      end if;
    end if;
  end if;

  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists use_cases_before_update on public.use_cases;
create trigger use_cases_before_update
  before update on public.use_cases
  for each row execute function public.use_cases_before_update();

-- ---------------------------------------------------------------------
-- 6. Row Level Security
-- ---------------------------------------------------------------------
alter table public.departments enable row level security;
alter table public.profiles    enable row level security;
alter table public.use_cases   enable row level security;

-- Table privileges: logged-in users only (RLS narrows them down further).
revoke all on public.departments, public.profiles, public.use_cases from anon;
grant select                         on public.departments to authenticated;
grant select, update                 on public.profiles    to authenticated;
grant select, insert, update, delete on public.use_cases   to authenticated;

-- departments: every logged-in user can read
drop policy if exists "departments: logged-in users read" on public.departments;
create policy "departments: logged-in users read"
  on public.departments for select
  to authenticated
  using (true);

-- profiles: read own, managers read all (needed for author names)
drop policy if exists "profiles: read own or manager reads all" on public.profiles;
create policy "profiles: read own or manager reads all"
  on public.profiles for select
  to authenticated
  using (id = auth.uid() or public.is_manager());

-- profiles: update own (name, department); role is blocked by the trigger
drop policy if exists "profiles: update own" on public.profiles;
create policy "profiles: update own"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());
-- No insert policy: profiles are only created by the sign-up trigger.

-- use_cases: read own, managers read all
drop policy if exists "use_cases: read own or manager reads all" on public.use_cases;
create policy "use_cases: read own or manager reads all"
  on public.use_cases for select
  to authenticated
  using (user_id = auth.uid() or public.is_manager());

-- use_cases: create only as yourself
drop policy if exists "use_cases: insert own" on public.use_cases;
create policy "use_cases: insert own"
  on public.use_cases for insert
  to authenticated
  with check (user_id = auth.uid());

-- use_cases: update own, managers update all (columns limited by the trigger)
drop policy if exists "use_cases: update own or manager" on public.use_cases;
create policy "use_cases: update own or manager"
  on public.use_cases for update
  to authenticated
  using (user_id = auth.uid() or public.is_manager())
  with check (user_id = auth.uid() or public.is_manager());

-- use_cases: delete own only
drop policy if exists "use_cases: delete own" on public.use_cases;
create policy "use_cases: delete own"
  on public.use_cases for delete
  to authenticated
  using (user_id = auth.uid());
