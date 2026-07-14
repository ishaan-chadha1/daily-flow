"use client";

import { motion } from "framer-motion";
import { Flame } from "lucide-react";
import { format } from "date-fns";
import { greetingForNow } from "@/lib/dates";
import BoardMenu from "./BoardMenu";

interface HeaderProps {
  streak: number;
  /** 0..1 fraction of today's tasks completed */
  progress: number;
  doneCount: number;
  totalCount: number;
  /** Counts across the whole board (all dates), for the bulk actions menu. */
  allCompletedCount: number;
  allCount: number;
  onClearCompleted: () => void;
  onWipeAll: () => void;
}

export default function Header({
  streak,
  progress,
  doneCount,
  totalCount,
  allCompletedCount,
  allCount,
  onClearCompleted,
  onWipeAll,
}: HeaderProps) {
  const pct = Math.round(progress * 100);

  return (
    <header className="mx-auto w-full max-w-5xl px-4 pt-8 sm:px-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <motion.h1
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-2xl font-semibold tracking-tight"
          >
            {greetingForNow()}.
          </motion.h1>
          <p className="mt-0.5 text-sm text-muted">
            {format(new Date(), "EEEE, MMMM d")}
            {totalCount > 0 && (
              <span className="text-muted/70">
                {" "}
                · {doneCount} of {totalCount} done today
              </span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-2">
        {/* Streak chip */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass flex items-center gap-2.5 rounded-xl px-3.5 py-2"
          title="Consecutive days with every routine task completed"
        >
          <motion.span
            animate={{ scale: [1, 1.08, 1] }}
            transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
          >
            <Flame className="size-5 fill-ember/30 text-ember" />
          </motion.span>
          <div className="leading-none">
            <motion.span
              key={streak}
              initial={{ scale: 1.3 }}
              animate={{ scale: 1 }}
              className="align-middle text-lg font-bold tabular-nums"
            >
              {streak}
            </motion.span>
            <span className="ml-1.5 align-middle text-[11px] font-medium uppercase tracking-wider text-muted">
              day streak
            </span>
          </div>
        </motion.div>

        <BoardMenu
          completedCount={allCompletedCount}
          totalCount={allCount}
          onClearCompleted={onClearCompleted}
          onWipeAll={onWipeAll}
        />
        </div>
      </div>

      {/* Daily progress bar */}
      <div className="mt-5 flex items-center gap-3">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ type: "spring", stiffness: 90, damping: 20 }}
            className="h-full rounded-full bg-gradient-to-r from-ice to-neon"
          />
        </div>
        <span className="w-9 text-right font-medium tabular-nums text-xs text-muted">
          {pct}%
        </span>
      </div>
    </header>
  );
}
