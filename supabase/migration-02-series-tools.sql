-- Migration 02: series tools + cleanup. Includes migration 01, so run
-- this one file in the Supabase SQL Editor (safe to run twice).

-- 1. Allow specific-weekday recurrence ('days:1,3' = Mon+Wed).
alter table public.tasks drop constraint if exists tasks_recurrence_rule_check;
alter table public.tasks add constraint tasks_recurrence_rule_check
  check (
    recurrence_rule is null
    or recurrence_rule in ('daily', 'weekdays', 'weekly')
    or recurrence_rule like 'days:%'
  );

-- 2. 'skipped' marks a single day of a recurring task as removed.
--    The row stays as a tombstone so the generator can't resurrect it.
alter table public.tasks add column if not exists skipped boolean not null default false;

-- 3. Clean up duplicate recurring instances created by the old generator
--    (same title + type + date). Keeps the completed one if any, else the oldest.
delete from public.tasks t
using (
  select id,
         row_number() over (
           partition by title, type, due_date
           order by is_completed desc, created_at asc
         ) as rn
  from public.tasks
  where recurrence_rule is not null
) d
where t.id = d.id and d.rn > 1;
