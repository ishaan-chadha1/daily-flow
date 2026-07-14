"use client";

import { motion } from "framer-motion";
import { Plus } from "lucide-react";

/** Floating action button for quick task capture. */
export default function FAB({ onClick }: { onClick: () => void }) {
  return (
    <motion.button
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      whileHover={{ scale: 1.06 }}
      whileTap={{ scale: 0.94 }}
      transition={{ type: "spring", stiffness: 380, damping: 24 }}
      onClick={onClick}
      aria-label="Add task"
      className="fixed bottom-7 right-7 z-30 flex size-13 items-center justify-center rounded-full bg-neon text-black shadow-[0_4px_20px_rgba(52,211,153,0.35),0_8px_24px_rgba(0,0,0,0.5)]"
    >
      <Plus className="size-6" strokeWidth={2.5} />
    </motion.button>
  );
}
