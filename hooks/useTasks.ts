"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { store } from "@/lib/store";
import { todayStr } from "@/lib/dates";
import { calcRoutineStreak } from "@/lib/streak";
import { missingRecurringInstances } from "@/lib/recurrence";
import type { NewTask, Task } from "@/lib/types";

// Module-level lock so React StrictMode's double-mounted effects (and week
// navigation) can't run the maintenance pass concurrently and double-insert.
let maintenanceRunning = false;

/**
 * Owns all task state. On load (and whenever the visible horizon extends)
 * it runs two maintenance passes:
 *  1. Recurrence — materialize instances of recurring tasks up to `horizon`,
 *     so the week ahead is visible and plannable.
 *  2. Rollover — incomplete 'work' tasks with allow_rollover move to today.
 *     Routine tasks never roll over; a missed routine breaks the streak.
 */
export function useTasks(horizon: string) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const today = todayStr();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (maintenanceRunning) return;
      maintenanceRunning = true;
      try {
        let all = await store.list();

        // 1. Materialize recurring instances through the horizon.
        const missing = missingRecurringInstances(all, horizon);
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
        maintenanceRunning = false;
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [horizon, today]);

  const addTask = useCallback(
    async (draft: NewTask) => {
      const created = await store.insert(draft);
      let all = [...tasks, created];
      // A new recurring task should appear across the visible week immediately.
      if (created.recurrence_rule) {
        const missing = missingRecurringInstances(all, horizon);
        for (const inst of missing) {
          const extra = await store.insert(inst);
          all = [...all, extra];
        }
      }
      setTasks(all);
    },
    [tasks, horizon],
  );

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

  /** Delete every instance of a recurring series (or just the one task). */
  const deleteSeries = useCallback(
    async (id: string) => {
      const target = tasks.find((t) => t.id === id);
      if (!target) return;
      const victims = target.recurrence_rule
        ? tasks.filter(
            (t) =>
              t.recurrence_rule === target.recurrence_rule &&
              t.title === target.title &&
              t.type === target.type,
          )
        : [target];
      setTasks((prev) => prev.filter((t) => !victims.some((v) => v.id === t.id)));
      for (const v of victims) await store.remove(v.id);
    },
    [tasks],
  );

  const tasksOn = useCallback(
    (date: string) =>
      tasks
        .filter((t) => t.due_date === date)
        .sort((a, b) =>
          (a.time_slot_start ?? "99").localeCompare(b.time_slot_start ?? "99"),
        ),
    [tasks],
  );

  const todayTasks = useMemo(() => tasksOn(today), [tasksOn, today]);

  const streak = useMemo(() => calcRoutineStreak(tasks), [tasks]);

  const progress = useMemo(() => {
    if (todayTasks.length === 0) return 0;
    return todayTasks.filter((t) => t.is_completed).length / todayTasks.length;
  }, [todayTasks]);

  return {
    tasks,
    todayTasks,
    tasksOn,
    loading,
    streak,
    progress,
    addTask,
    toggleTask,
    deleteTask,
    deleteSeries,
  };
}
