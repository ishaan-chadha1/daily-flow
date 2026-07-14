# DailyFlow ⚡

A hyper-premium daily routine scheduler and task manager. Dark glassmorphic UI, animated with Framer Motion, backed by Supabase (with a zero-config localStorage fallback), and armed with an aggressively persistent notification engine.

## Features

- **Two task types** — `routine` tasks are fixed to their day (miss one and your streak breaks); `work` tasks automatically roll over to today if left incomplete at midnight.
- **Routine streak** — a fiery animated counter of consecutive days all routine tasks were completed, plus a daily progress bar.
- **List / Calendar toggle** — a pill switch crossfades between a grouped checklist (Morning / Afternoon / Evening / Anytime) and a time-blocked day timeline with a live "now" line.
- **Recurring tasks** — daily, weekdays, or weekly; instances self-materialize on load.
- **Aggressive nagging** — while the tab is open, any task past its end time triggers a browser notification every 3 minutes until you complete it.
- **No auth** — boots straight into a single-tenant dashboard.

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:3000. With no configuration the app runs on **localStorage** (seeded with sample tasks) so you can try it immediately.

## Connecting Supabase (free plan)

1. Create a project at [supabase.com](https://supabase.com).
2. In the SQL Editor, run [`supabase/schema.sql`](supabase/schema.sql).
3. Copy `.env.local.example` to `.env.local` and fill in your project URL and anon key (Project Settings → API).
4. Restart the dev server. The footer badge disappears when Supabase is live.

> **Note:** the schema grants the anon key full access because the app is deliberately single-tenant with no login. Don't reuse that policy in a multi-user app.

## Notifications

The app requests notification permission on first load. Grant it, and any incomplete task whose `time_slot_end` has passed will nag you every 3 minutes (per task) while the tab is open. Marking the task complete stops it.

## Stack

Next.js (App Router) · React · TypeScript · Tailwind CSS v4 · Framer Motion · Lucide React · Supabase · date-fns

## Structure

```
app/            layout, page, global theme (Tailwind v4 CSS config)
components/     Dashboard, Header, ViewToggle, ListView, CalendarView,
                TaskCard, AddTaskModal, FAB
hooks/          useTasks (state + rollover + recurrence), useAggressiveNagging
lib/            types, dates, streak/recurrence math, store (Supabase ⇄ localStorage)
supabase/       schema.sql
```
