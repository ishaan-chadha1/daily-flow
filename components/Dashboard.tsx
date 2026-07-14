"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { addDays, format, parseISO, startOfWeek } from "date-fns";
import Header from "./Header";
import ViewToggle from "./ViewToggle";
import WeekStrip from "./WeekStrip";
import ListView from "./ListView";
import CalendarView from "./CalendarView";
import AddTaskModal from "./AddTaskModal";
import FAB from "./FAB";
import { useTasks } from "@/hooks/useTasks";
import { useAggressiveNagging } from "@/hooks/useAggressiveNagging";
import { usingSupabase } from "@/lib/supabase";
import { todayStr } from "@/lib/dates";
import type { ViewMode } from "@/lib/types";

export default function Dashboard() {
  const [selectedDate, setSelectedDate] = useState(todayStr());

  // The visible week (Mon–Sun) around the selected date. Recurring tasks
  // materialize through the end of this week so it's fully plannable.
  const weekDays = useMemo(() => {
    const start = startOfWeek(parseISO(selectedDate), { weekStartsOn: 1 });
    return Array.from({ length: 7 }, (_, i) => format(addDays(start, i), "yyyy-MM-dd"));
  }, [selectedDate]);

  const {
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
    clearCompleted,
    wipeAll,
  } = useTasks(weekDays[6]);
  useAggressiveNagging(todayTasks);

  const [view, setView] = useState<ViewMode>("list");
  const [modalOpen, setModalOpen] = useState(false);

  // Everything here derives from the client clock and local storage, so
  // render only after mount to avoid SSR/client hydration mismatches.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!mounted || loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <motion.div
          animate={{ opacity: [0.4, 1, 0.4] }}
          transition={{ duration: 1.4, repeat: Infinity }}
          className="text-xs font-medium tracking-[0.2em] text-muted"
        >
          LOADING YOUR WEEK…
        </motion.div>
      </div>
    );
  }

  const dayTasks = tasksOn(selectedDate);

  return (
    <div className="min-h-screen pb-24">
      <Header
        streak={streak}
        progress={progress}
        doneCount={todayTasks.filter((t) => t.is_completed).length}
        totalCount={todayTasks.length}
        allCompletedCount={tasks.filter((t) => t.is_completed && !t.skipped).length}
        allCount={tasks.filter((t) => !t.skipped).length}
        onClearCompleted={clearCompleted}
        onWipeAll={wipeAll}
      />

      {/* Week strip + view toggle */}
      <div className="mx-auto mt-6 flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-4 sm:px-6">
        <WeekStrip
          weekDays={weekDays}
          selectedDate={selectedDate}
          onSelect={setSelectedDate}
          tasksOn={tasksOn}
        />
        <ViewToggle view={view} onChange={setView} />
      </div>

      <main className="mx-auto mt-6 w-full max-w-5xl px-4 sm:px-6">
        {/* Crossfade between views */}
        <AnimatePresence mode="wait">
          <motion.div
            key={view === "list" ? `list-${selectedDate}` : "week"}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
          >
            {view === "list" ? (
              <div className="mx-auto max-w-2xl">
                <ListView
                  tasks={dayTasks}
                  selectedDate={selectedDate}
                  onToggle={toggleTask}
                  onDelete={deleteTask}
                  onDeleteSeries={deleteSeries}
                />
              </div>
            ) : (
              <CalendarView
                weekDays={weekDays}
                selectedDate={selectedDate}
                onSelectDate={setSelectedDate}
                tasksOn={tasksOn}
                onToggle={toggleTask}
              />
            )}
          </motion.div>
        </AnimatePresence>

        {!usingSupabase && (
          <p className="mt-10 text-center text-xs text-muted/50">
            Running on local storage — add Supabase keys to <code>.env.local</code> to
            sync to the cloud.
          </p>
        )}
      </main>

      <FAB onClick={() => setModalOpen(true)} />
      <AddTaskModal
        open={modalOpen}
        defaultDate={selectedDate}
        onClose={() => setModalOpen(false)}
        onSubmit={addTask}
      />
    </div>
  );
}
