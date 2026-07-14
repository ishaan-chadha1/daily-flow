import { format, parse } from "date-fns";

/** Local-timezone yyyy-MM-dd for "today". All rollover math keys off this. */
export function todayStr(): string {
  return format(new Date(), "yyyy-MM-dd");
}

/** Normalize a Postgres time ('07:30:00') or 'HH:mm' string to 'HH:mm'. */
export function normalizeTime(t: string | null): string | null {
  if (!t) return null;
  return t.slice(0, 5);
}

/** 'HH:mm' → minutes since midnight, or null. */
export function timeToMinutes(t: string | null): number | null {
  const norm = normalizeTime(t);
  if (!norm) return null;
  const [h, m] = norm.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
}

/** Minutes since midnight right now (local time). */
export function minutesNow(now: Date = new Date()): number {
  return now.getHours() * 60 + now.getMinutes();
}

/** 'HH:mm' → '7:30 AM' for display. */
export function formatTime(t: string | null): string {
  const norm = normalizeTime(t);
  if (!norm) return "";
  return format(parse(norm, "HH:mm", new Date()), "h:mm a");
}

export function greetingForNow(now: Date = new Date()): string {
  const h = now.getHours();
  if (h < 5) return "Burning the midnight oil";
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}
