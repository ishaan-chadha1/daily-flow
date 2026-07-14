"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { format, parseISO } from "date-fns";
import { isOverdue } from "./TaskCard";
import { formatTime, minutesNow, timeToMinutes, todayStr } from "@/lib/dates";
import type { Task } from "@/lib/types";

const END_HOUR = 24;
const PX_PER_MIN = 0.8; // 48px per hour

interface Positioned {
  task: Task;
  start: number;
  end: number;
  lane: number;
  lanes: number;
}

/**
 * Assign overlapping tasks to side-by-side lanes (Google Calendar style).
 * Greedy: sort by start, reuse the first lane that has ended, and give
 * every member of an overlap cluster the cluster's total lane count.
 */
function layoutDay(tasks: Task[]): Positioned[] {
  const items = tasks
    .map((task) => {
      const start = timeToMinutes(task.time_slot_start) ?? 0;
      const end = Math.max(timeToMinutes(task.time_slot_end) ?? start + 30, start + 20);
      return { task, start, end, lane: 0, lanes: 1 };
    })
    .sort((a, b) => a.start - b.start || b.end - a.end);

  let cluster: Positioned[] = [];
  let laneEnds: number[] = [];
  let clusterEnd = -1;

  const closeCluster = () => {
    for (const item of cluster) item.lanes = laneEnds.length;
    cluster = [];
    laneEnds = [];
  };

  for (const item of items) {
    if (item.start >= clusterEnd) closeCluster();
    const free = laneEnds.findIndex((end) => end <= item.start);
    item.lane = free === -1 ? laneEnds.length : free;
    laneEnds[item.lane] = item.end;
    cluster.push(item);
    clusterEnd = Math.max(clusterEnd, item.end);
  }
  closeCluster();
  return items;
}

interface CalendarViewProps {
  /** The 7 yyyy-MM-dd dates of the visible week (Mon–Sun). */
  weekDays: string[];
  selectedDate: string;
  onSelectDate: (date: string) => void;
  tasksOn: (date: string) => Task[];
  onToggle: (id: string) => void;
}

/** Full week grid: 7 day columns × time rows, Google-Calendar style. */
export default function CalendarView({
  weekDays,
  selectedDate,
  onSelectDate,
  tasksOn,
  onToggle,
}: CalendarViewProps) {
  // Re-render every 30s so the "now" line and overdue states stay live.
  const [now, setNow] = useState(() => minutesNow());
  useEffect(() => {
    const id = setInterval(() => setNow(minutesNow()), 30_000);
    return () => clearInterval(id);
  }, []);

  const today = todayStr();

  // Start the grid an hour before the week's earliest task (default 6 AM),
  // so 5 AM routines aren't clamped off the top.
  const earliestStart = weekDays
    .flatMap((d) => tasksOn(d))
    .reduce((min, t) => {
      const m = timeToMinutes(t.time_slot_start);
      return m !== null && m < min ? m : min;
    }, 6 * 60);
  const startHour = Math.max(0, Math.floor(earliestStart / 60));

  const totalHeight = (END_HOUR - startHour) * 60 * PX_PER_MIN;
  const nowY = (now - startHour * 60) * PX_PER_MIN;

  const blockStyle = (task: Task, overdue: boolean) => {
    if (task.is_completed) return "border-l-neon/60 bg-neon/[0.06] text-muted";
    if (overdue) return "border-l-crimson bg-crimson/[0.09]";
    if (task.type === "routine") return "border-l-ice bg-ice/[0.08]";
    return "border-l-grape bg-grape/[0.09]";
  };

  return (
    <div className="glass overflow-hidden rounded-2xl">
      {/* Day header row */}
      <div className="grid border-b border-white/[0.06]" style={{ gridTemplateColumns: "44px repeat(7, 1fr)" }}>
        <div />
        {weekDays.map((date) => {
          const d = parseISO(date);
          const isToday = date === today;
          const isSelected = date === selectedDate;
          return (
            <button
              key={date}
              onClick={() => onSelectDate(date)}
              className={`flex flex-col items-center gap-0.5 border-l border-white/[0.04] py-2.5 transition-colors hover:bg-white/[0.03] ${
                isSelected ? "bg-white/[0.05]" : ""
              }`}
            >
              <span className="text-[10px] font-medium uppercase tracking-wider text-muted">
                {format(d, "EEE")}
              </span>
              <span
                className={`flex size-6 items-center justify-center rounded-full text-sm font-semibold tabular-nums ${
                  isToday ? "bg-neon text-black" : "text-foreground"
                }`}
              >
                {format(d, "d")}
              </span>
            </button>
          );
        })}
      </div>

      {/* Time grid */}
      <div className="grid" style={{ gridTemplateColumns: "44px repeat(7, 1fr)" }}>
        {/* Hour gutter */}
        <div className="relative" style={{ height: totalHeight }}>
          {Array.from({ length: END_HOUR - startHour }, (_, i) => {
            const hour = startHour + i;
            const label = hour === 12 ? "12p" : hour < 12 ? `${hour}a` : `${hour - 12}p`;
            return (
              <span
                key={hour}
                className="absolute right-2 -translate-y-1/2 text-[10px] tabular-nums text-muted/50"
                style={{ top: i * 60 * PX_PER_MIN }}
              >
                {i > 0 ? label : ""}
              </span>
            );
          })}
        </div>

        {/* Day columns */}
        {weekDays.map((date) => {
          const positioned = layoutDay(
            tasksOn(date).filter((t) => timeToMinutes(t.time_slot_start) !== null),
          );
          const isToday = date === today;

          return (
            <div
              key={date}
              className="relative border-l border-white/[0.04]"
              style={{ height: totalHeight }}
            >
              {/* Hour gridlines */}
              {Array.from({ length: END_HOUR - startHour - 1 }, (_, i) => (
                <div
                  key={i}
                  className="absolute inset-x-0 border-t border-white/[0.045]"
                  style={{ top: (i + 1) * 60 * PX_PER_MIN }}
                />
              ))}

              {/* "Now" line on today's column */}
              {isToday && nowY >= 0 && nowY <= totalHeight && (
                <div className="absolute inset-x-0 z-20" style={{ top: nowY }}>
                  <div className="h-px bg-crimson" />
                  <div className="absolute -top-[3px] -left-[3px] size-[7px] rounded-full bg-crimson" />
                </div>
              )}

              {/* Task blocks, laid out in lanes when they overlap */}
              {positioned.map(({ task, start, end, lane, lanes }) => {
                const overdue = isOverdue(task, now);
                const top = (start - startHour * 60) * PX_PER_MIN;
                const height = Math.max(26, (end - start) * PX_PER_MIN);
                return (
                  <motion.button
                    key={task.id}
                    layout
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    onClick={() => onToggle(task.id)}
                    title={`${task.title} · ${formatTime(task.time_slot_start)}–${formatTime(
                      task.time_slot_end,
                    )} — click to ${task.is_completed ? "uncheck" : "complete"}`}
                    className={`absolute z-10 overflow-hidden rounded-md border-l-2 px-1.5 py-1 text-left transition-opacity hover:opacity-85 ${blockStyle(
                      task,
                      overdue,
                    )}`}
                    style={{
                      top,
                      height,
                      left: `calc(${(lane / lanes) * 100}% + 2px)`,
                      width: `calc(${100 / lanes}% - 4px)`,
                    }}
                  >
                    <p
                      className={`truncate text-[11px] font-semibold leading-tight ${
                        task.is_completed ? "line-through" : ""
                      }`}
                    >
                      {task.title}
                    </p>
                    <p className="truncate text-[10px] tabular-nums text-muted">
                      {formatTime(task.time_slot_start)}
                    </p>
                  </motion.button>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
