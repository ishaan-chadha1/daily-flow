-- ============================================================
-- DailyFlow — Supabase schema
-- Single-tenant personal task manager (no auth by design).
-- Run this in the Supabase SQL Editor of a fresh project.
-- ============================================================

create extension if not exists "pgcrypto";

create table if not exists public.tasks (
  id               uuid primary key default gen_random_uuid(),
  title            text not null,
  description      text,
  type             text not null check (type in ('routine', 'work')),
  is_completed     boolean not null default false,
  due_date         date not null default current_date,
  time_slot_start  time,
  time_slot_end    time,
  -- 'daily' | 'weekdays' | 'weekly' | 'days:1,3' (Mon+Wed; 0=Sun..6=Sat) | null
  recurrence_rule  text check (
    recurrence_rule is null
    or recurrence_rule in ('daily', 'weekdays', 'weekly')
    or recurrence_rule like 'days:%'
  ),
  -- Only meaningful for type = 'work'. Routine tasks never roll over.
  allow_rollover   boolean not null default false,
  -- A removed single day of a recurring task (tombstone: hidden in the UI,
  -- kept in the table so the recurrence generator doesn't recreate it).
  skipped          boolean not null default false,
  created_at       timestamptz not null default now()
);

create index if not exists tasks_due_date_idx on public.tasks (due_date);
create index if not exists tasks_type_idx     on public.tasks (type);

-- This app is intentionally single-tenant with no login, so the anon
-- key gets full access. Do NOT reuse this policy in a multi-user app.
alter table public.tasks enable row level security;

drop policy if exists "anon full access" on public.tasks;
create policy "anon full access"
  on public.tasks
  for all
  to anon
  using (true)
  with check (true);
