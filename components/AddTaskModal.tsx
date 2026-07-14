"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Briefcase, Repeat, X } from "lucide-react";
import { todayStr } from "@/lib/dates";
import type { NewTask, RecurrenceRule, TaskType } from "@/lib/types";

interface AddTaskModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (task: NewTask) => Promise<void>;
}

const inputCls =
  "w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm outline-none transition-colors placeholder:text-muted/50 focus:border-neon/50 focus:bg-white/[0.06]";

export default function AddTaskModal({ open, onClose, onSubmit }: AddTaskModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<TaskType>("routine");
  const [dueDate, setDueDate] = useState(todayStr());
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [recurrence, setRecurrence] = useState<RecurrenceRule>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  // Fresh form each time the panel opens.
  useEffect(() => {
    if (open) {
      setTitle("");
      setDescription("");
      setType("routine");
      setDueDate(todayStr());
      setStart("");
      setEnd("");
      setRecurrence(null);
      setError("");
    }
  }, [open]);

  // Esc to close.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const submit = async () => {
    if (!title.trim()) {
      setError("Give the task a title.");
      return;
    }
    if (start && end && end <= start) {
      setError("End time must be after the start time.");
      return;
    }
    setSaving(true);
    try {
      await onSubmit({
        title: title.trim(),
        description: description.trim() || null,
        type,
        is_completed: false,
        due_date: dueDate,
        time_slot_start: start || null,
        time_slot_end: end || null,
        recurrence_rule: recurrence,
        allow_rollover: type === "work", // work rolls over; routine never does
      });
      onClose();
    } catch {
      setError("Couldn't save the task. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
          />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 34 }}
            className="glass fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col gap-5 overflow-y-auto rounded-l-3xl !bg-[#0c0c12]/95 p-7"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold tracking-tight">New task</h2>
              <button
                onClick={onClose}
                aria-label="Close"
                className="rounded-lg p-1.5 text-muted transition-colors hover:bg-white/10 hover:text-foreground"
              >
                <X className="size-5" />
              </button>
            </div>

            {/* Type selector */}
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: "routine", label: "Routine", icon: Repeat, hint: "Fixed to its day" },
                  { id: "work", label: "Work", icon: Briefcase, hint: "Rolls over daily" },
                ] as const
              ).map(({ id, label, icon: Icon, hint }) => (
                <button
                  key={id}
                  onClick={() => setType(id)}
                  className={`rounded-xl border p-3 text-left transition-all ${
                    type === id
                      ? id === "routine"
                        ? "border-ice/60 bg-ice/10"
                        : "border-grape/60 bg-grape/10"
                      : "border-white/10 bg-white/[0.03] hover:border-white/20"
                  }`}
                >
                  <Icon
                    className={`mb-1.5 size-4 ${id === "routine" ? "text-ice" : "text-grape"}`}
                  />
                  <div className="text-sm font-semibold">{label}</div>
                  <div className="text-xs text-muted">{hint}</div>
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-3.5">
              <input
                autoFocus
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && submit()}
                placeholder="Task title"
                className={inputCls}
              />
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Description (optional)"
                rows={2}
                className={`${inputCls} resize-none`}
              />

              <label className="text-xs font-medium uppercase tracking-wider text-muted">
                Date
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className={`${inputCls} mt-1.5`}
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="text-xs font-medium uppercase tracking-wider text-muted">
                  Starts
                  <input
                    type="time"
                    value={start}
                    onChange={(e) => setStart(e.target.value)}
                    className={`${inputCls} mt-1.5`}
                  />
                </label>
                <label className="text-xs font-medium uppercase tracking-wider text-muted">
                  Ends
                  <input
                    type="time"
                    value={end}
                    onChange={(e) => setEnd(e.target.value)}
                    className={`${inputCls} mt-1.5`}
                  />
                </label>
              </div>

              <label className="text-xs font-medium uppercase tracking-wider text-muted">
                Repeats
                <select
                  value={recurrence ?? ""}
                  onChange={(e) =>
                    setRecurrence((e.target.value || null) as RecurrenceRule)
                  }
                  className={`${inputCls} mt-1.5 appearance-none`}
                >
                  <option value="">Never</option>
                  <option value="daily">Every day</option>
                  <option value="weekdays">Weekdays</option>
                  <option value="weekly">Weekly</option>
                </select>
              </label>

              <p className="text-xs text-muted/70">
                {type === "work"
                  ? "Work tasks automatically roll over to today if left incomplete at midnight."
                  : "Routine tasks never roll over — missing one breaks your streak."}
              </p>

              {error && <p className="text-sm font-medium text-crimson">{error}</p>}
            </div>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              onClick={submit}
              disabled={saving}
              className="mt-auto rounded-xl bg-gradient-to-r from-neon to-ice py-3 font-bold text-black shadow-[0_0_24px_rgba(45,255,143,0.35)] transition-opacity disabled:opacity-50"
            >
              {saving ? "Saving…" : "Add task"}
            </motion.button>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
