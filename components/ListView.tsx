"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Moon, Sun, Sunrise, Sparkles } from "lucide-react";
import TaskCard from "./TaskCard";
import { timeToMinutes } from "@/lib/dates";
import type { Task } from "@/lib/types";

interface ListViewProps {
  tasks: Task[];
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}

const GROUPS = [
  { id: "morning", label: "Morning", icon: Sunrise, test: (m: number) => m < 12 * 60 },
  { id: "afternoon", label: "Afternoon", icon: Sun, test: (m: number) => m >= 12 * 60 && m < 17 * 60 },
  { id: "evening", label: "Evening", icon: Moon, test: (m: number) => m >= 17 * 60 },
] as const;

/** Distraction-free checklist grouped by time of day. */
export default function ListView({ tasks, onToggle, onDelete }: ListViewProps) {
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
      <div className="py-20 text-center text-muted">
        <p className="text-lg font-medium">Nothing scheduled today.</p>
        <p className="mt-1 text-sm">Hit the + button to plan your day.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      {sections.map(({ id, label, icon: Icon, tasks: sectionTasks }) => (
        <section key={id}>
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted">
            <Icon className="size-4" />
            {label}
            <span className="text-muted/50">
              {sectionTasks.filter((t) => t.is_completed).length}/{sectionTasks.length}
            </span>
          </div>
          <div className="flex flex-col gap-3">
            <AnimatePresence mode="popLayout">
              {sectionTasks.map((task) => (
                <TaskCard key={task.id} task={task} onToggle={onToggle} onDelete={onDelete} />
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
        {tasks.every((t) => t.is_completed)
          ? "All clear. Go touch grass. 🌱"
          : `${tasks.filter((t) => !t.is_completed).length} left today`}
      </motion.p>
    </div>
  );
}
