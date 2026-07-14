"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { store } from "@/lib/store";
import { todayStr } from "@/lib/dates";
import { calcRoutineStreak, missingRecurringInstances } from "@/lib/streak";
import type { NewTask, Task } from "@/lib/types";

/**
 * Owns all task state. On load it runs two maintenance passes:
 *  1. Recurrence — materialize instances of recurring tasks up to today.
 *  2. Rollover — incomplete 'work' tasks with allow_rollover move to today.
 *     Routine tasks never roll over; a missed routine breaks the streak.
 */
export function useTasks() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const today = todayStr();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        let all = await store.list();

        // 1. Materialize recurring instances.
        const missing = missingRecurringInstances(all);
        for (const inst of missing) {
          const created = await store.insert(inst);
          all = [...all, created];
        }

        // 2. Roll incomplete work tasks forward to today.
        const rollable = all.filter(
          (t) =>
            t.type === "work" &&
            t.allow_rollover &&
            !t.is_completed &&
            t.due_date < today,
        );
        for (const t of rollable) {
          await store.update(t.id, { due_date: today });
        }
        if (rollable.length > 0) {
          const rolledIds = new Set(rollable.map((t) => t.id));
          all = all.map((t) => (rolledIds.has(t.id) ? { ...t, due_date: today } : t));
        }

        if (!cancelled) setTasks(all);
      } catch (err) {
        console.error("Failed to load tasks", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [today]);

  const addTask = useCallback(async (draft: NewTask) => {
    const created = await store.insert(draft);
    setTasks((prev) => [...prev, created]);
  }, []);

  const toggleTask = useCallback(async (id: string) => {
    let next = false;
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        next = !t.is_completed;
        return { ...t, is_completed: next };
      }),
    );
    await store.update(id, { is_completed: next });
  }, []);

  const deleteTask = useCallback(async (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    await store.remove(id);
  }, []);

  const todayTasks = useMemo(
    () =>
      tasks
        .filter((t) => t.due_date === today)
        .sort((a, b) => (a.time_slot_start ?? "99").localeCompare(b.time_slot_start ?? "99")),
    [tasks, today],
  );

  const streak = useMemo(() => calcRoutineStreak(tasks), [tasks]);

  const progress = useMemo(() => {
    if (todayTasks.length === 0) return 0;
    return todayTasks.filter((t) => t.is_completed).length / todayTasks.length;
  }, [todayTasks]);

  return { tasks, todayTasks, loading, streak, progress, addTask, toggleTask, deleteTask };
}
