import { addDays, differenceInCalendarDays, format, parseISO, subDays } from "date-fns";
import { todayStr } from "./dates";
import type { RecurrenceRule, Task } from "./types";

/**
 * Current routine streak: consecutive days (walking back from today)
 * on which every scheduled routine task was completed.
 *
 * - If today's routines aren't all done yet, today is neutral: the streak
 *   counts from yesterday and isn't broken until the day actually ends.
 * - Days with no routine tasks scheduled don't break the streak, but
 *   don't extend it either.
 */
export function calcRoutineStreak(tasks: Task[]): number {
  const routines = tasks.filter((t) => t.type === "routine");
  if (routines.length === 0) return 0;

  const byDate = new Map<string, Task[]>();
  for (const t of routines) {
    const list = byDate.get(t.due_date) ?? [];
    list.push(t);
    byDate.set(t.due_date, list);
  }

  const earliest = routines.reduce(
    (min, t) => (t.due_date < min ? t.due_date : min),
    routines[0].due_date,
  );

  let streak = 0;
  let day = parseISO(todayStr());

  // Today only counts once it's fully complete.
  const todayGroup = byDate.get(todayStr());
  if (todayGroup && todayGroup.every((t) => t.is_completed)) streak++;
  day = subDays(day, 1);

  while (format(day, "yyyy-MM-dd") >= earliest) {
    const group = byDate.get(format(day, "yyyy-MM-dd"));
    if (group && group.length > 0) {
      if (!group.every((t) => t.is_completed)) break;
      streak++;
    }
    day = subDays(day, 1);
  }
  return streak;
}

/** Does a recurrence rule fire on the given date? */
export function ruleMatchesDay(
  rule: RecurrenceRule,
  date: Date,
  templateDate: Date,
): boolean {
  switch (rule) {
    case "daily":
      return true;
    case "weekdays":
      return date.getDay() !== 0 && date.getDay() !== 6;
    case "weekly":
      return date.getDay() === templateDate.getDay();
    default:
      return false;
  }
}

/**
 * Compute the recurring-task instances missing between each series'
 * latest instance and today. Series are keyed by title + type.
 */
export function missingRecurringInstances(tasks: Task[]): Omit<Task, "id" | "created_at">[] {
  const recurring = tasks.filter((t) => t.recurrence_rule);
  const series = new Map<string, Task>();
  for (const t of recurring) {
    const key = `${t.type}::${t.title}`;
    const latest = series.get(key);
    if (!latest || t.due_date > latest.due_date) series.set(key, t);
  }

  const out: Omit<Task, "id" | "created_at">[] = [];
  const today = parseISO(todayStr());
  for (const template of series.values()) {
    const latestDate = parseISO(template.due_date);
    const gap = differenceInCalendarDays(today, latestDate);
    for (let i = 1; i <= gap; i++) {
      const day = addDays(latestDate, i);
      if (!ruleMatchesDay(template.recurrence_rule, day, latestDate)) continue;
      out.push({
        title: template.title,
        description: template.description,
        type: template.type,
        is_completed: false,
        due_date: format(day, "yyyy-MM-dd"),
        time_slot_start: template.time_slot_start,
        time_slot_end: template.time_slot_end,
        recurrence_rule: template.recurrence_rule,
        allow_rollover: template.allow_rollover,
      });
    }
  }
  return out;
}
