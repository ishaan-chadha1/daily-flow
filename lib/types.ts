export type TaskType = "routine" | "work";
/**
 * 'daily' | 'weekdays' | 'weekly' (same weekday as the original task)
 * | 'days:1,3' (specific weekdays, 0=Sun..6=Sat) | null (one-off)
 */
export type RecurrenceRule = string | null;
export type ViewMode = "list" | "calendar";

export interface Task {
  id: string;
  title: string;
  description: string | null;
  type: TaskType;
  is_completed: boolean;
  /** yyyy-MM-dd */
  due_date: string;
  /** HH:mm (normalized) or null for unscheduled */
  time_slot_start: string | null;
  time_slot_end: string | null;
  recurrence_rule: RecurrenceRule;
  allow_rollover: boolean;
  /** True = this single day of a recurring task was removed (tombstone). */
  skipped: boolean;
  created_at: string;
}

export type NewTask = Omit<Task, "id" | "created_at">;
