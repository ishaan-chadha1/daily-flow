"use client";

import { motion } from "framer-motion";
import { Plus } from "lucide-react";

/** Glowing floating action button for quick task capture. */
export default function FAB({ onClick }: { onClick: () => void }) {
  return (
    <motion.button
      initial={{ scale: 0, rotate: -90 }}
      animate={{ scale: 1, rotate: 0 }}
      whileHover={{ scale: 1.08 }}
      whileTap={{ scale: 0.92 }}
      transition={{ type: "spring", stiffness: 380, damping: 22 }}
      onClick={onClick}
      aria-label="Add task"
      className="fixed bottom-8 right-8 z-30 flex size-16 items-center justify-center rounded-full bg-gradient-to-br from-neon to-ice text-black shadow-[0_0_36px_rgba(45,255,143,0.5),0_8px_24px_rgba(0,0,0,0.5)]"
    >
      <Plus className="size-8" strokeWidth={2.5} />
    </motion.button>
  );
}
