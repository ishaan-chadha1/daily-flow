"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { isOverdue } from "./TaskCard";
import { formatTime, minutesNow, timeToMinutes } from "@/lib/dates";
import type { Task } from "@/lib/types";

const START_HOUR = 6;
const END_HOUR = 24;
const PX_PER_MIN = 1; // 60px per hour

interface CalendarViewProps {
  tasks: Task[];
  onToggle: (id: string) => void;
}

/** Today as a vertical timeline with positioned time blocks. */
export default function CalendarView({ tasks, onToggle }: CalendarViewProps) {
  // Re-render every 30s so the "now" line and overdue states stay live.
  const [now, setNow] = useState(() => minutesNow());
  useEffect(() => {
    const id = setInterval(() => setNow(minutesNow()), 30_000);
    return () => clearInterval(id);
  }, []);

  const scheduled = tasks.filter((t) => timeToMinutes(t.time_slot_start) !== null);
  const unscheduled = tasks.filter((t) => timeToMinutes(t.time_slot_start) === null);

  const totalHeight = (END_HOUR - START_HOUR) * 60 * PX_PER_MIN;
  const nowY = (now - START_HOUR * 60) * PX_PER_MIN;

  const topFor = (t: Task) =>
    Math.max(0, ((timeToMinutes(t.time_slot_start) ?? 0) - START_HOUR * 60) * PX_PER_MIN);
  const heightFor = (t: Task) => {
    const start = timeToMinutes(t.time_slot_start) ?? 0;
    const end = timeToMinutes(t.time_slot_end) ?? start + 30;
    return Math.max(34, (end - start) * PX_PER_MIN);
  };

  return (
    <div>
      {unscheduled.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-2">
          {unscheduled.map((t) => (
            <button
              key={t.id}
              onClick={() => onToggle(t.id)}
              className={`glass rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                t.is_completed ? "text-neon line-through opacity-60" : "hover:border-white/20"
              }`}
            >
              {t.title}
            </button>
          ))}
        </div>
      )}

      <div className="glass relative overflow-hidden rounded-2xl">
        <div className="relative" style={{ height: totalHeight }}>
          {/* Hour gridlines + labels */}
          {Array.from({ length: END_HOUR - START_HOUR }, (_, i) => {
            const hour = START_HOUR + i;
            const label = hour === 12 ? "12 PM" : hour < 12 ? `${hour} AM` : `${hour - 12} PM`;
            return (
              <div
                key={hour}
                className="absolute inset-x-0 border-t border-white/[0.05]"
                style={{ top: i * 60 * PX_PER_MIN }}
              >
                <span className="absolute -top-2 left-3 font-mono text-[10px] text-muted/60">
                  {label}
                </span>
              </div>
            );
          })}

          {/* "Now" indicator */}
          {nowY >= 0 && nowY <= totalHeight && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="absolute inset-x-0 z-20"
              style={{ top: nowY }}
            >
              <div className="h-px bg-crimson shadow-[0_0_8px_rgba(255,51,85,0.8)]" />
              <div className="absolute -top-[3px] left-1 size-[7px] rounded-full bg-crimson shadow-[0_0_8px_rgba(255,51,85,0.9)]" />
            </motion.div>
          )}

          {/* Task blocks */}
          {scheduled.map((task, i) => {
            const overdue = isOverdue(task, now);
            return (
              <motion.div
                key={task.id}
                layout
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.04, type: "spring", stiffness: 300, damping: 28 }}
                className={`absolute z-10 flex items-start gap-2 overflow-hidden rounded-xl border p-2 pr-3 backdrop-blur-sm ${
                  task.is_completed
                    ? "border-neon/25 bg-neon/[0.07] opacity-60"
                    : overdue
                      ? "border-crimson/50 bg-crimson/10 shadow-[0_0_18px_rgba(255,51,85,0.2)]"
                      : task.type === "routine"
                        ? "border-ice/30 bg-ice/[0.08]"
                        : "border-grape/35 bg-grape/[0.1]"
                }`}
                style={{ top: topFor(task), height: heightFor(task), left: 64, right: 12 }}
              >
                <motion.button
                  whileTap={{ scale: 0.8 }}
                  onClick={() => onToggle(task.id)}
                  aria-label={task.is_completed ? "Mark incomplete" : "Mark complete"}
                  className={`mt-0.5 flex size-4.5 shrink-0 items-center justify-center rounded-full border-2 ${
                    task.is_completed
                      ? "border-neon bg-neon"
                      : "border-white/30 hover:border-neon/70"
                  }`}
                >
                  {task.is_completed && <Check className="size-3 text-black" strokeWidth={4} />}
                </motion.button>
                <div className="min-w-0">
                  <p
                    className={`truncate text-sm font-semibold leading-tight ${
                      task.is_completed ? "line-through" : ""
                    }`}
                  >
                    {task.title}
                  </p>
                  <p className="font-mono text-[10px] text-muted">
                    {formatTime(task.time_slot_start)} – {formatTime(task.time_slot_end)}
                    {overdue && <span className="ml-2 font-sans font-semibold text-crimson">overdue</span>}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
