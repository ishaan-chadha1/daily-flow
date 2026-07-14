"use client";

import { AnimatePresence, motion } from "framer-motion";
import { AlarmClockMinus, Check, Repeat, Trash2 } from "lucide-react";
import { formatTime, minutesNow, timeToMinutes } from "@/lib/dates";
import type { Task } from "@/lib/types";

export function isOverdue(task: Task, nowMins: number = minutesNow()): boolean {
  if (task.is_completed) return false;
  const end = timeToMinutes(task.time_slot_end);
  return end !== null && end < nowMins;
}

interface TaskCardProps {
  task: Task;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}

export default function TaskCard({ task, onToggle, onDelete }: TaskCardProps) {
  const overdue = isOverdue(task);
  const typeColor = task.type === "routine" ? "text-ice" : "text-grape";

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.18 } }}
      transition={{ type: "spring", stiffness: 400, damping: 32 }}
      className={`glass group relative flex items-start gap-4 rounded-2xl p-4 transition-colors ${
        overdue
          ? "border-crimson/40 shadow-[0_0_24px_rgba(255,51,85,0.18)]"
          : "hover:border-white/15"
      } ${task.is_completed ? "opacity-55" : ""}`}
    >
      {/* Completion toggle with pop micro-interaction */}
      <motion.button
        whileTap={{ scale: 0.8 }}
        onClick={() => onToggle(task.id)}
        aria-label={task.is_completed ? "Mark incomplete" : "Mark complete"}
        className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
          task.is_completed
            ? "border-neon bg-neon shadow-[0_0_14px_rgba(45,255,143,0.5)]"
            : overdue
              ? "border-crimson/70 hover:border-crimson"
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
              <Check className="size-4 text-black" strokeWidth={3.5} />
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="relative min-w-0 truncate font-semibold tracking-tight">
            {task.title}
            {/* Animated strike-through */}
            <motion.span
              aria-hidden
              initial={false}
              animate={{ scaleX: task.is_completed ? 1 : 0 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
              className="absolute left-0 top-1/2 h-[2px] w-full origin-left rounded bg-neon/80"
            />
          </span>
          {task.recurrence_rule && (
            <Repeat className={`size-3.5 shrink-0 ${typeColor}`} aria-label="Recurring" />
          )}
        </div>

        {task.description && (
          <p className="mt-0.5 line-clamp-2 text-sm text-muted">{task.description}</p>
        )}

        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
          <span
            className={`rounded-full px-2 py-0.5 font-medium uppercase tracking-wider ${
              task.type === "routine"
                ? "bg-ice/10 text-ice"
                : "bg-grape/15 text-grape"
            }`}
          >
            {task.type}
          </span>
          {task.time_slot_start && (
            <span className="font-mono text-muted">
              {formatTime(task.time_slot_start)}
              {task.time_slot_end ? ` – ${formatTime(task.time_slot_end)}` : ""}
            </span>
          )}
          {overdue && (
            <motion.span
              animate={{ opacity: [1, 0.45, 1] }}
              transition={{ duration: 1.6, repeat: Infinity }}
              className="flex items-center gap-1 font-semibold text-crimson"
            >
              <AlarmClockMinus className="size-3.5" /> Overdue
            </motion.span>
          )}
          {task.type === "work" && task.allow_rollover && !task.is_completed && (
            <span className="text-muted/70">rolls over</span>
          )}
        </div>
      </div>

      <button
        onClick={() => onDelete(task.id)}
        aria-label="Delete task"
        className="mt-0.5 shrink-0 rounded-lg p-1.5 text-muted/50 opacity-0 transition-all hover:bg-crimson/15 hover:text-crimson group-hover:opacity-100"
      >
        <Trash2 className="size-4" />
      </button>
    </motion.div>
  );
}
