"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { MoreHorizontal } from "lucide-react";

interface BoardMenuProps {
  completedCount: number;
  totalCount: number;
  onClearCompleted: () => void;
  onWipeAll: () => void;
}

/**
 * The "…" board menu: bulk destructive actions with a two-tap confirm
 * (first tap arms the item, second tap fires it).
 */
export default function BoardMenu({
  completedCount,
  totalCount,
  onClearCompleted,
  onWipeAll,
}: BoardMenuProps) {
  const [open, setOpen] = useState(false);
  const [arming, setArming] = useState<"clear" | "wipe" | null>(null);

  const close = () => {
    setOpen(false);
    setArming(null);
  };

  const items = [
    {
      id: "clear" as const,
      label: `Clear completed (${completedCount})`,
      confirm: "Tap again to confirm",
      disabled: completedCount === 0,
      action: onClearCompleted,
    },
    {
      id: "wipe" as const,
      label: `Wipe everything (${totalCount})`,
      confirm: "Tap again — deletes ALL tasks",
      disabled: totalCount === 0,
      action: onWipeAll,
    },
  ];

  return (
    <div className="relative">
      <button
        onClick={() => (open ? close() : setOpen(true))}
        aria-label="Board actions"
        className={`rounded-lg p-2 transition-colors ${
          open ? "bg-white/10 text-foreground" : "text-muted hover:bg-white/10 hover:text-foreground"
        }`}
      >
        <MoreHorizontal className="size-5" />
      </button>

      <AnimatePresence>
        {open && (
          <>
            <div className="fixed inset-0 z-30" onClick={close} />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: -4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -4 }}
              transition={{ duration: 0.12 }}
              className="absolute right-0 top-full z-40 mt-1 w-56 overflow-hidden rounded-xl border border-white/10 bg-[#131318] py-1 shadow-xl"
            >
              {items.map(({ id, label, confirm, disabled, action }) => (
                <button
                  key={id}
                  disabled={disabled}
                  onClick={() => {
                    if (arming === id) {
                      action();
                      close();
                    } else {
                      setArming(id);
                    }
                  }}
                  className={`block w-full px-3.5 py-2.5 text-left text-[13px] transition-colors disabled:opacity-40 ${
                    arming === id
                      ? "bg-crimson/15 font-semibold text-crimson"
                      : "text-foreground hover:bg-white/[0.06]"
                  }`}
                >
                  {arming === id ? confirm : label}
                </button>
              ))}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
