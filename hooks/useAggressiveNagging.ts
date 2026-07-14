"use client";

import { useEffect, useRef } from "react";
import { minutesNow, timeToMinutes, formatTime } from "@/lib/dates";
import type { Task } from "@/lib/types";

const CHECK_EVERY_MS = 20_000; // poll cadence while the tab is open
const NAG_EVERY_MS = 3 * 60_000; // re-notify a task at most every 3 minutes

/**
 * The aggressive nagging engine.
 *
 * While the tab is open, checks every 20s for today's incomplete tasks
 * whose time_slot_end has passed, and fires a browser notification per
 * task every 3 minutes until it's marked complete. Uses the task id as
 * the notification tag so repeats replace (not stack) in the tray, with
 * renotify to keep each one loud.
 */
export function useAggressiveNagging(todayTasks: Task[]) {
  const lastNagged = useRef<Map<string, number>>(new Map());
  const tasksRef = useRef(todayTasks);
  tasksRef.current = todayTasks;

  // Request permission cleanly on first load.
  useEffect(() => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    if (Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !("Notification" in window)) return;

    const check = () => {
      if (Notification.permission !== "granted") return;
      const now = Date.now();
      const nowMins = minutesNow();

      for (const task of tasksRef.current) {
        if (task.is_completed) continue;
        const end = timeToMinutes(task.time_slot_end);
        if (end === null || end > nowMins) continue;

        const last = lastNagged.current.get(task.id) ?? 0;
        if (now - last < NAG_EVERY_MS) continue;

        const overdueMins = nowMins - end;
        try {
          new Notification(`⏰ Overdue: ${task.title}`, {
            body: `Was due at ${formatTime(task.time_slot_end)} — ${
              overdueMins < 60
                ? `${overdueMins} min overdue`
                : `${Math.floor(overdueMins / 60)}h ${overdueMins % 60}m overdue`
            }. Mark it complete to stop the nagging.`,
            tag: task.id,
            requireInteraction: true,
            // Not in the TS lib for all targets, but supported by Chromium.
            ...({ renotify: true } as NotificationOptions),
          });
          lastNagged.current.set(task.id, now);
        } catch (err) {
          console.error("Notification failed", err);
        }
      }
    };

    check();
    const id = setInterval(check, CHECK_EVERY_MS);
    return () => clearInterval(id);
  }, []);
}
