import { supabase } from "./supabase";
import { normalizeTime, todayStr } from "./dates";
import type { NewTask, Task } from "./types";

/**
 * Data layer. One interface, two backends:
 *  - Supabase when NEXT_PUBLIC_SUPABASE_* env vars are set
 *  - localStorage otherwise (zero-config first boot)
 */
export interface TaskStore {
  list(): Promise<Task[]>;
  insert(task: NewTask): Promise<Task>;
  update(id: string, patch: Partial<Task>): Promise<void>;
  remove(id: string): Promise<void>;
  removeMany(ids: string[]): Promise<void>;
}

function normalize(task: Task): Task {
  return {
    ...task,
    description: task.description ?? null,
    time_slot_start: normalizeTime(task.time_slot_start),
    time_slot_end: normalizeTime(task.time_slot_end),
    recurrence_rule: task.recurrence_rule ?? null,
    skipped: task.skipped ?? false,
  };
}

/* ---------------------------------- Supabase ---------------------------- */

const supabaseStore: TaskStore = {
  async list() {
    const { data, error } = await supabase!
      .from("tasks")
      .select("*")
      .order("due_date", { ascending: true })
      .order("time_slot_start", { ascending: true, nullsFirst: false });
    if (error) throw error;
    return (data as Task[]).map(normalize);
  },
  async insert(task) {
    const { data, error } = await supabase!
      .from("tasks")
      .insert(task)
      .select()
      .single();
    if (error) throw error;
    return normalize(data as Task);
  },
  async update(id, patch) {
    const { error } = await supabase!.from("tasks").update(patch).eq("id", id);
    if (error) throw error;
  },
  async remove(id) {
    const { error } = await supabase!.from("tasks").delete().eq("id", id);
    if (error) throw error;
  },
  async removeMany(ids) {
    if (ids.length === 0) return;
    const { error } = await supabase!.from("tasks").delete().in("id", ids);
    if (error) throw error;
  },
};

/* -------------------------------- localStorage --------------------------- */

const LS_KEY = "daily-flow:tasks";
const LS_SEEDED_KEY = "daily-flow:seeded";

function seedTasks(): Task[] {
  const today = todayStr();
  const mk = (
    t: Omit<NewTask, "description" | "skipped"> & { description?: string },
  ): Task => ({
    id: crypto.randomUUID(),
    created_at: new Date().toISOString(),
    description: t.description ?? null,
    skipped: false,
    ...t,
  });
  return [
    mk({
      title: "Hydrate + morning stretch",
      description: "Full glass of water, 10 minutes of mobility.",
      type: "routine",
      is_completed: false,
      due_date: today,
      time_slot_start: "07:00",
      time_slot_end: "07:30",
      recurrence_rule: "daily",
      allow_rollover: false,
    }),
    mk({
      title: "Deep work: priority project",
      description: "Phone in the other room. One task, two hours.",
      type: "work",
      is_completed: false,
      due_date: today,
      time_slot_start: "09:00",
      time_slot_end: "11:00",
      recurrence_rule: null,
      allow_rollover: true,
    }),
    mk({
      title: "Lunch walk",
      type: "routine",
      is_completed: false,
      due_date: today,
      time_slot_start: "13:00",
      time_slot_end: "13:30",
      recurrence_rule: "weekdays",
      allow_rollover: false,
    }),
    mk({
      title: "Inbox zero sweep",
      type: "work",
      is_completed: false,
      due_date: today,
      time_slot_start: "16:00",
      time_slot_end: "16:30",
      recurrence_rule: null,
      allow_rollover: true,
    }),
    mk({
      title: "Evening reading",
      description: "30 pages, no screens.",
      type: "routine",
      is_completed: false,
      due_date: today,
      time_slot_start: "21:00",
      time_slot_end: "21:45",
      recurrence_rule: "daily",
      allow_rollover: false,
    }),
  ];
}

function readLocal(): Task[] {
  if (typeof window === "undefined") return [];
  if (!localStorage.getItem(LS_SEEDED_KEY)) {
    localStorage.setItem(LS_KEY, JSON.stringify(seedTasks()));
    localStorage.setItem(LS_SEEDED_KEY, "1");
  }
  try {
    return (JSON.parse(localStorage.getItem(LS_KEY) ?? "[]") as Task[]).map(normalize);
  } catch {
    return [];
  }
}

function writeLocal(tasks: Task[]) {
  localStorage.setItem(LS_KEY, JSON.stringify(tasks));
}

const localStore: TaskStore = {
  async list() {
    return readLocal();
  },
  async insert(task) {
    const full: Task = { id: crypto.randomUUID(), created_at: new Date().toISOString(), ...task };
    writeLocal([...readLocal(), full]);
    return normalize(full);
  },
  async update(id, patch) {
    writeLocal(readLocal().map((t) => (t.id === id ? { ...t, ...patch } : t)));
  },
  async remove(id) {
    writeLocal(readLocal().filter((t) => t.id !== id));
  },
  async removeMany(ids) {
    const set = new Set(ids);
    writeLocal(readLocal().filter((t) => !set.has(t.id)));
  },
};

export const store: TaskStore = supabase ? supabaseStore : localStore;
