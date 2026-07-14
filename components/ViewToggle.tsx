"use client";

import { motion } from "framer-motion";
import { CalendarDays, List } from "lucide-react";
import type { ViewMode } from "@/lib/types";

interface ViewToggleProps {
  view: ViewMode;
  onChange: (view: ViewMode) => void;
}

const OPTIONS: { id: ViewMode; label: string; icon: typeof List }[] = [
  { id: "list", label: "Day", icon: List },
  { id: "calendar", label: "Week", icon: CalendarDays },
];

/** Pill toggle with a spring-loaded sliding highlight (shared layoutId). */
export default function ViewToggle({ view, onChange }: ViewToggleProps) {
  return (
    <div className="glass flex w-fit shrink-0 rounded-full p-1">
      {OPTIONS.map(({ id, label, icon: Icon }) => {
        const active = view === id;
        return (
          <button
            key={id}
            onClick={() => onChange(id)}
            className={`relative flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
              active ? "text-foreground" : "text-muted hover:text-foreground"
            }`}
          >
            {active && (
              <motion.span
                layoutId="view-pill"
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
                className="absolute inset-0 rounded-full border border-white/10 bg-white/10"
              />
            )}
            <Icon className="relative z-10 size-4" />
            <span className="relative z-10">{label}</span>
          </button>
        );
      })}
    </div>
  );
}
