"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Trash2 } from "lucide-react";
import { parseISO } from "date-fns";
import { formatTime, minutesNow, timeToMinutes, todayStr } from "@/lib/dates";
import { recurrenceLabel } from "@/lib/recurrence";
import type { Task } from "@/lib/types";

/** Overdue = incomplete, scheduled for today, and past its end time. */
export function isOverdue(task: Task, nowMins: number = minutesNow()): boolean {
  if (task.is_completed || task.due_date !== todayStr()) return false;
  const end = timeToMinutes(task.time_slot_end);
  return end !== null && end < nowMins;
}

interface TaskCardProps {
  task: Task;
  onToggle: (id: string) => void;
  /** Removes just this task (recurring instances become skip-tombstones). */
  onDelete: (id: string) => void;
  /** Wipes every instance of the recurring series. */
  onDeleteSeries: (id: string) => void;
}

export default function TaskCard({ task, onToggle, onDelete, onDeleteSeries }: TaskCardProps) {
  const overdue = isOverdue(task);
  const repeat = recurrenceLabel(task.recurrence_rule, parseISO(task.due_date));
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.15 } }}
      transition={{ type: "spring", stiffness: 400, damping: 32 }}
      className={`glass group relative flex items-center gap-3.5 rounded-xl px-4 py-3 transition-colors ${
        overdue ? "border-crimson/35" : "hover:border-white/15"
      } ${task.is_completed ? "opacity-50" : ""}`}
    >
      {/* Completion toggle with pop micro-interaction */}
      <motion.button
        whileTap={{ scale: 0.8 }}
        onClick={() => onToggle(task.id)}
        aria-label={task.is_completed ? "Mark incomplete" : "Mark complete"}
        className={`flex size-5.5 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
          task.is_completed
            ? "border-neon bg-neon"
            : overdue
              ? "border-crimson/60 hover:border-crimson"
              : "border-white/25 hover:border-neon/70"
        }`}
      >
        <AnimatePresence>
          {task.is_completed && (
            <motion.span
              initial={{ scale: 0, rotate: -45 }}
              animate={{ scale: 1, rotate: 0 }}
              exit={{ scale: 0 }}
              transition={{ type: "spring", stiffness: 600, damping: 22 }}
            >
              <Check className="size-3.5 text-black" strokeWidth={3.5} />
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>

      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <span className="relative min-w-0 truncate text-[15px] font-medium">
            {task.title}
            {/* Animated strike-through */}
            <motion.span
              aria-hidden
              initial={false}
              animate={{ scaleX: task.is_completed ? 1 : 0 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              className="absolute left-0 top-1/2 h-px w-full origin-left bg-neon/70"
            />
          </span>
          {task.time_slot_start && (
            <span className="shrink-0 text-xs tabular-nums text-muted">
              {formatTime(task.time_slot_start)}
              {task.time_slot_end ? `–${formatTime(task.time_slot_end)}` : ""}
            </span>
          )}
        </div>

        {task.description && (
          <p className="mt-0.5 line-clamp-1 text-[13px] text-muted/80">{task.description}</p>
        )}

        <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px]">
          <span
            className={`flex items-center gap-1 font-medium ${
              task.type === "routine" ? "text-ice/80" : "text-grape/90"
            }`}
          >
            <span
              className={`size-1.5 rounded-full ${
                task.type === "routine" ? "bg-ice/70" : "bg-grape/70"
              }`}
            />
            {task.type === "routine" ? "Routine" : "Work"}
          </span>
          {repeat && <span className="text-muted/70">{repeat}</span>}
          {overdue && (
            <motion.span
              animate={{ opacity: [1, 0.5, 1] }}
              transition={{ duration: 1.8, repeat: Infinity }}
              className="font-semibold text-crimson"
            >
              Overdue
            </motion.span>
          )}
        </div>
      </div>

      {/* Delete: one-off tasks delete directly; recurring tasks get a
          choice between removing just this day or the whole series. */}
      <div className="relative shrink-0">
        <button
          onClick={() =>
            task.recurrence_rule ? setMenuOpen((o) => !o) : onDelete(task.id)
          }
          aria-label="Delete task"
          className={`rounded-lg p-1.5 text-muted/40 transition-all hover:bg-crimson/15 hover:text-crimson group-hover:opacity-100 ${
            menuOpen ? "bg-crimson/15 text-crimson opacity-100" : "opacity-0"
          }`}
        >
          <Trash2 className="size-4" />
        </button>

        <AnimatePresence>
          {menuOpen && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setMenuOpen(false)} />
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: -4 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: -4 }}
                transition={{ duration: 0.12 }}
                className="absolute right-0 top-full z-40 mt-1 w-44 overflow-hidden rounded-xl border border-white/10 bg-[#131318] py-1 shadow-xl"
              >
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    onDelete(task.id);
                  }}
                  className="block w-full px-3.5 py-2 text-left text-[13px] text-foreground transition-colors hover:bg-white/[0.06]"
                >
                  Remove just this day
                </button>
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    onDeleteSeries(task.id);
                  }}
                  className="block w-full px-3.5 py-2 text-left text-[13px] font-medium text-crimson transition-colors hover:bg-crimson/10"
                >
                  Delete entire series
                </button>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
