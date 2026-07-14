"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Moon, Sun, Sunrise, Sparkles } from "lucide-react";
import TaskCard from "./TaskCard";
import { timeToMinutes, todayStr } from "@/lib/dates";
import type { Task } from "@/lib/types";

interface ListViewProps {
  tasks: Task[];
  selectedDate: string;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onDeleteSeries: (id: string) => void;
}

const GROUPS = [
  { id: "morning", label: "Morning", icon: Sunrise, test: (m: number) => m < 12 * 60 },
  { id: "afternoon", label: "Afternoon", icon: Sun, test: (m: number) => m >= 12 * 60 && m < 17 * 60 },
  { id: "evening", label: "Evening", icon: Moon, test: (m: number) => m >= 17 * 60 },
] as const;

/** Distraction-free checklist for one day, grouped by time of day. */
export default function ListView({
  tasks,
  selectedDate,
  onToggle,
  onDelete,
  onDeleteSeries,
}: ListViewProps) {
  const grouped = GROUPS.map((g) => ({
    ...g,
    tasks: tasks.filter((t) => {
      const m = timeToMinutes(t.time_slot_start);
      return m !== null && g.test(m);
    }),
  }));
  const anytime = tasks.filter((t) => timeToMinutes(t.time_slot_start) === null);

  const sections = [
    ...grouped,
    { id: "anytime", label: "Anytime", icon: Sparkles, tasks: anytime },
  ].filter((s) => s.tasks.length > 0);

  if (tasks.length === 0) {
    return (
      <div className="py-16 text-center text-muted">
        <p className="font-medium">
          Nothing scheduled {selectedDate === todayStr() ? "today" : "this day"}.
        </p>
        <p className="mt-1 text-sm text-muted/70">Hit the + button to add something.</p>
      </div>
    );
  }

  const remaining = tasks.filter((t) => !t.is_completed).length;

  return (
    <div className="flex flex-col gap-6">
      {sections.map(({ id, label, icon: Icon, tasks: sectionTasks }) => (
        <section key={id}>
          <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.15em] text-muted">
            <Icon className="size-3.5" />
            {label}
            <span className="font-normal text-muted/50">
              {sectionTasks.filter((t) => t.is_completed).length}/{sectionTasks.length}
            </span>
          </div>
          <div className="flex flex-col gap-2">
            <AnimatePresence mode="popLayout">
              {sectionTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onToggle={onToggle}
                  onDelete={onDelete}
                  onDeleteSeries={onDeleteSeries}
                />
              ))}
            </AnimatePresence>
          </div>
        </section>
      ))}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="pb-4 text-center text-xs text-muted/60"
      >
        {remaining === 0 ? "All clear. 🌱" : `${remaining} left`}
      </motion.p>
    </div>
  );
}
