"use client";

import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { addDays, format, parseISO } from "date-fns";
import { todayStr } from "@/lib/dates";
import type { Task } from "@/lib/types";

interface WeekStripProps {
  /** The 7 yyyy-MM-dd dates of the visible week (Mon–Sun). */
  weekDays: string[];
  selectedDate: string;
  onSelect: (date: string) => void;
  tasksOn: (date: string) => Task[];
}

/** Seven day pills with completion dots, plus prev/next week arrows. */
export default function WeekStrip({ weekDays, selectedDate, onSelect, tasksOn }: WeekStripProps) {
  const today = todayStr();

  const shiftWeek = (dir: 1 | -1) =>
    onSelect(format(addDays(parseISO(selectedDate), dir * 7), "yyyy-MM-dd"));

  return (
    <div className="flex items-center gap-1.5">
      <button
        onClick={() => shiftWeek(-1)}
        aria-label="Previous week"
        className="rounded-lg p-1.5 text-muted transition-colors hover:bg-white/10 hover:text-foreground"
      >
        <ChevronLeft className="size-4" />
      </button>

      <div className="flex gap-1">
        {weekDays.map((date) => {
          const d = parseISO(date);
          const isSelected = date === selectedDate;
          const isToday = date === today;
          const dayTasks = tasksOn(date);
          const allDone = dayTasks.length > 0 && dayTasks.every((t) => t.is_completed);

          return (
            <button
              key={date}
              onClick={() => onSelect(date)}
              className={`relative flex w-11 flex-col items-center rounded-xl py-1.5 transition-colors ${
                isSelected ? "text-foreground" : "text-muted hover:text-foreground"
              }`}
            >
              {isSelected && (
                <motion.span
                  layoutId="day-pill"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  className="absolute inset-0 rounded-xl border border-white/10 bg-white/[0.07]"
                />
              )}
              <span className="relative z-10 text-[10px] font-medium uppercase tracking-wider">
                {format(d, "EEE")}
              </span>
              <span
                className={`relative z-10 text-sm font-semibold tabular-nums ${
                  isToday ? "text-neon" : ""
                }`}
              >
                {format(d, "d")}
              </span>
              {/* Task indicator dot */}
              <span
                className={`relative z-10 mt-0.5 size-1 rounded-full ${
                  dayTasks.length === 0
                    ? "bg-transparent"
                    : allDone
                      ? "bg-neon"
                      : "bg-white/30"
                }`}
              />
            </button>
          );
        })}
      </div>

      <button
        onClick={() => shiftWeek(1)}
        aria-label="Next week"
        className="rounded-lg p-1.5 text-muted transition-colors hover:bg-white/10 hover:text-foreground"
      >
        <ChevronRight className="size-4" />
      </button>
    </div>
  );
}
