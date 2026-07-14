import { addDays, differenceInCalendarDays, format, parseISO } from "date-fns";
import type { RecurrenceRule, Task } from "./types";

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** Parse 'days:1,3' → [1, 3]. Returns null for non-days rules. */
export function parseDaysRule(rule: RecurrenceRule): number[] | null {
  if (!rule?.startsWith("days:")) return null;
  const days = rule
    .slice(5)
    .split(",")
    .map(Number)
    .filter((d) => Number.isInteger(d) && d >= 0 && d <= 6);
  return days.length > 0 ? days : null;
}

export function makeDaysRule(days: number[]): string {
  return `days:${[...days].sort((a, b) => a - b).join(",")}`;
}

/** Does a recurrence rule fire on the given date? */
export function ruleMatchesDay(
  rule: RecurrenceRule,
  date: Date,
  templateDate: Date,
): boolean {
  if (rule === "daily") return true;
  if (rule === "weekdays") return date.getDay() !== 0 && date.getDay() !== 6;
  if (rule === "weekly") return date.getDay() === templateDate.getDay();
  const days = parseDaysRule(rule);
  return days ? days.includes(date.getDay()) : false;
}

/** Human label for a rule: 'Daily', 'Weekdays', 'Mon, Wed'… */
export function recurrenceLabel(rule: RecurrenceRule, templateDate?: Date): string {
  if (!rule) return "";
  if (rule === "daily") return "Daily";
  if (rule === "weekdays") return "Weekdays";
  if (rule === "weekly")
    return templateDate ? `Every ${DAY_LABELS[templateDate.getDay()]}` : "Weekly";
  const days = parseDaysRule(rule);
  if (!days) return "";
  if (days.length === 7) return "Daily";
  return days.map((d) => DAY_LABELS[d]).join(", ");
}

/**
 * Instances of recurring tasks missing between each series' latest
 * instance and `horizon` (inclusive), so the week ahead is plannable.
 * Series are keyed by title + type; duplicates are skipped.
 */
export function missingRecurringInstances(
  tasks: Task[],
  horizon: string,
): Omit<Task, "id" | "created_at">[] {
  const recurring = tasks.filter((t) => t.recurrence_rule);
  const series = new Map<string, Task>();
  for (const t of recurring) {
    const key = `${t.type}::${t.title}`;
    const latest = series.get(key);
    if (!latest || t.due_date > latest.due_date) series.set(key, t);
  }

  const existing = new Set(tasks.map((t) => `${t.type}::${t.title}::${t.due_date}`));
  const out: Omit<Task, "id" | "created_at">[] = [];
  const horizonDate = parseISO(horizon);

  for (const template of series.values()) {
    const latestDate = parseISO(template.due_date);
    // Safety cap so a stale series can't generate months of rows at once.
    const gap = Math.min(differenceInCalendarDays(horizonDate, latestDate), 62);
    for (let i = 1; i <= gap; i++) {
      const day = addDays(latestDate, i);
      if (!ruleMatchesDay(template.recurrence_rule, day, latestDate)) continue;
      const dueDate = format(day, "yyyy-MM-dd");
      if (existing.has(`${template.type}::${template.title}::${dueDate}`)) continue;
      out.push({
        title: template.title,
        description: template.description,
        type: template.type,
        is_completed: false,
        due_date: dueDate,
        time_slot_start: template.time_slot_start,
        time_slot_end: template.time_slot_end,
        recurrence_rule: template.recurrence_rule,
        allow_rollover: template.allow_rollover,
        skipped: false,
      });
    }
  }
  return out;
}
