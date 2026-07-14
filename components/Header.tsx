"use client";

import { motion } from "framer-motion";
import { Flame } from "lucide-react";
import { format } from "date-fns";
import { greetingForNow } from "@/lib/dates";

interface HeaderProps {
  streak: number;
  /** 0..1 fraction of today's tasks completed */
  progress: number;
}

export default function Header({ streak, progress }: HeaderProps) {
  const pct = Math.round(progress * 100);

  return (
    <header className="mx-auto w-full max-w-3xl px-4 pt-10">
      <div className="flex items-end justify-between gap-4">
        <div>
          <motion.h1
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-3xl font-bold tracking-tight sm:text-4xl"
          >
            {greetingForNow()}.
          </motion.h1>
          <p className="mt-1 text-sm text-muted">
            {format(new Date(), "EEEE, MMMM d")}
          </p>
        </div>

        {/* Fiery streak counter */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass flex items-center gap-3 rounded-2xl px-4 py-3"
        >
          <motion.span
            animate={{ scale: [1, 1.18, 1], rotate: [0, -4, 3, 0] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
            className="drop-shadow-[0_0_12px_rgba(255,176,32,0.8)]"
          >
            <Flame className="size-7 fill-ember/40 text-ember" />
          </motion.span>
          <div className="leading-tight">
            <motion.div
              key={streak}
              initial={{ scale: 1.4, color: "var(--ember)" }}
              animate={{ scale: 1, color: "var(--foreground)" }}
              className="text-2xl font-bold tabular-nums"
            >
              {streak}
            </motion.div>
            <div className="text-[10px] font-medium uppercase tracking-widest text-muted">
              day streak
            </div>
          </div>
        </motion.div>
      </div>

      {/* Daily progress bar */}
      <div className="mt-6">
        <div className="mb-1.5 flex items-center justify-between text-xs text-muted">
          <span className="font-medium uppercase tracking-wider">
            Today&apos;s progress
          </span>
          <span className="font-mono tabular-nums">{pct}%</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-white/[0.06]">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ type: "spring", stiffness: 90, damping: 20 }}
            className="h-full rounded-full bg-gradient-to-r from-ice to-neon shadow-[0_0_12px_rgba(45,255,143,0.5)]"
          />
        </div>
      </div>
    </header>
  );
}
