import { format, parseISO, subDays } from "date-fns";
import { todayStr } from "./dates";
import type { Task } from "./types";

/**
 * Current routine streak: consecutive days (walking back from today)
 * on which every scheduled routine task was completed.
 *
 * - If today's routines aren't all done yet, today is neutral: the streak
 *   counts from yesterday and isn't broken until the day actually ends.
 * - Days with no routine tasks scheduled don't break the streak, but
 *   don't extend it either.
 * - Future (pre-materialized) instances are ignored.
 */
export function calcRoutineStreak(tasks: Task[]): number {
  const today = todayStr();
  // Skipped days are tombstones — they neither break nor extend the streak.
  const routines = tasks.filter(
    (t) => t.type === "routine" && !t.skipped && t.due_date <= today,
  );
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
  let day = parseISO(today);

  // Today only counts once it's fully complete.
  const todayGroup = byDate.get(today);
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
