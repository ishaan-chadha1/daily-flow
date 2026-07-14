"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Header from "./Header";
import ViewToggle from "./ViewToggle";
import ListView from "./ListView";
import CalendarView from "./CalendarView";
import AddTaskModal from "./AddTaskModal";
import FAB from "./FAB";
import { useTasks } from "@/hooks/useTasks";
import { useAggressiveNagging } from "@/hooks/useAggressiveNagging";
import { usingSupabase } from "@/lib/supabase";
import type { ViewMode } from "@/lib/types";

export default function Dashboard() {
  const { todayTasks, loading, streak, progress, addTask, toggleTask, deleteTask } =
    useTasks();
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
          className="text-sm font-medium tracking-widest text-muted"
        >
          LOADING YOUR DAY…
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-28">
      <Header streak={streak} progress={progress} />

      <ViewToggle view={view} onChange={setView} />

      <main className="mx-auto mt-8 w-full max-w-3xl px-4">
        {/* Crossfade between views */}
        <AnimatePresence mode="wait">
          <motion.div
            key={view}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
          >
            {view === "list" ? (
              <ListView tasks={todayTasks} onToggle={toggleTask} onDelete={deleteTask} />
            ) : (
              <CalendarView tasks={todayTasks} onToggle={toggleTask} />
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
        onClose={() => setModalOpen(false)}
        onSubmit={addTask}
      />
    </div>
  );
}
