export type TaskType = "routine" | "work";
export type RecurrenceRule = "daily" | "weekdays" | "weekly" | null;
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
  created_at: string;
}

export type NewTask = Omit<Task, "id" | "created_at">;
