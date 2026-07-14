"use client";

import { motion } from "framer-motion";
import { CalendarDays, List } from "lucide-react";
import type { ViewMode } from "@/lib/types";

interface ViewToggleProps {
  view: ViewMode;
  onChange: (view: ViewMode) => void;
}

const OPTIONS: { id: ViewMode; label: string; icon: typeof List }[] = [
  { id: "list", label: "List", icon: List },
  { id: "calendar", label: "Calendar", icon: CalendarDays },
];

/** Pill toggle with a spring-loaded sliding highlight (shared layoutId). */
export default function ViewToggle({ view, onChange }: ViewToggleProps) {
  return (
    <div className="glass mx-auto mt-8 flex w-fit rounded-full p-1">
      {OPTIONS.map(({ id, label, icon: Icon }) => {
        const active = view === id;
        return (
          <button
            key={id}
            onClick={() => onChange(id)}
            className={`relative flex items-center gap-2 rounded-full px-5 py-2 text-sm font-medium transition-colors ${
              active ? "text-black" : "text-muted hover:text-foreground"
            }`}
          >
            {active && (
              <motion.span
                layoutId="view-pill"
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
                className="absolute inset-0 rounded-full bg-gradient-to-r from-neon to-ice shadow-[0_0_18px_rgba(45,255,143,0.35)]"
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
