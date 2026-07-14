"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Briefcase, Repeat, X } from "lucide-react";
import { parseISO } from "date-fns";
import { todayStr } from "@/lib/dates";
import { makeDaysRule } from "@/lib/recurrence";
import type { NewTask, TaskType } from "@/lib/types";

type RepeatChoice = "never" | "daily" | "weekdays" | "custom";

interface AddTaskModalProps {
  open: boolean;
  /** The date selected in the dashboard — new tasks default to it. */
  defaultDate: string;
  onClose: () => void;
  onSubmit: (task: NewTask) => Promise<void>;
}

const inputCls =
  "w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm outline-none transition-colors placeholder:text-muted/50 focus:border-neon/40 focus:bg-white/[0.06]";

const labelCls = "text-[11px] font-medium uppercase tracking-wider text-muted";

// Monday-first picker; values are JS getDay() (0=Sun..6=Sat).
const WEEKDAYS = [
  { value: 1, label: "M" },
  { value: 2, label: "T" },
  { value: 3, label: "W" },
  { value: 4, label: "T" },
  { value: 5, label: "F" },
  { value: 6, label: "S" },
  { value: 0, label: "S" },
];

export default function AddTaskModal({ open, defaultDate, onClose, onSubmit }: AddTaskModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<TaskType>("routine");
  const [dueDate, setDueDate] = useState(defaultDate);
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [repeat, setRepeat] = useState<RepeatChoice>("never");
  const [customDays, setCustomDays] = useState<number[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  // Fresh form each time the panel opens.
  useEffect(() => {
    if (open) {
      setTitle("");
      setDescription("");
      setType("routine");
      setDueDate(defaultDate || todayStr());
      setStart("");
      setEnd("");
      setRepeat("never");
      setCustomDays([parseISO(defaultDate || todayStr()).getDay()]);
      setError("");
    }
  }, [open, defaultDate]);

  // Esc to close.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const toggleDay = (d: number) =>
    setCustomDays((prev) =>
      prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d],
    );

  const submit = async () => {
    if (!title.trim()) {
      setError("Give the task a title.");
      return;
    }
    if (start && end && end <= start) {
      setError("End time must be after the start time.");
      return;
    }
    if (repeat === "custom" && customDays.length === 0) {
      setError("Pick at least one day to repeat on.");
      return;
    }
    const recurrence_rule =
      repeat === "never"
        ? null
        : repeat === "custom"
          ? makeDaysRule(customDays)
          : repeat;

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
        recurrence_rule,
        // Only one-off work tasks roll over; repeating tasks own their days.
        allow_rollover: type === "work" && recurrence_rule === null,
        skipped: false,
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
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col gap-5 overflow-y-auto border-l border-white/10 bg-[#0b0b10] p-7"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold tracking-tight">New task</h2>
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
                        ? "border-ice/50 bg-ice/[0.07]"
                        : "border-grape/50 bg-grape/[0.08]"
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

              <label className={labelCls}>
                Date
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => {
                    setDueDate(e.target.value);
                    if (e.target.value)
                      setCustomDays((prev) =>
                        prev.length <= 1 ? [parseISO(e.target.value).getDay()] : prev,
                      );
                  }}
                  className={`${inputCls} mt-1.5`}
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className={labelCls}>
                  Starts
                  <input
                    type="time"
                    value={start}
                    onChange={(e) => setStart(e.target.value)}
                    className={`${inputCls} mt-1.5`}
                  />
                </label>
                <label className={labelCls}>
                  Ends
                  <input
                    type="time"
                    value={end}
                    onChange={(e) => setEnd(e.target.value)}
                    className={`${inputCls} mt-1.5`}
                  />
                </label>
              </div>

              <div>
                <span className={labelCls}>Repeats</span>
                <div className="mt-1.5 grid grid-cols-4 gap-1.5">
                  {(
                    [
                      { id: "never", label: "Never" },
                      { id: "daily", label: "Daily" },
                      { id: "weekdays", label: "Mon–Fri" },
                      { id: "custom", label: "Custom" },
                    ] as const
                  ).map(({ id, label }) => (
                    <button
                      key={id}
                      onClick={() => setRepeat(id)}
                      className={`rounded-lg border px-2 py-1.5 text-xs font-medium transition-colors ${
                        repeat === id
                          ? "border-neon/50 bg-neon/10 text-foreground"
                          : "border-white/10 bg-white/[0.03] text-muted hover:border-white/20"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {/* Specific weekday picker — e.g. class every Wed */}
                <AnimatePresence>
                  {repeat === "custom" && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="mt-2.5 flex gap-1.5">
                        {WEEKDAYS.map(({ value, label }, i) => (
                          <button
                            key={i}
                            onClick={() => toggleDay(value)}
                            className={`flex size-9 items-center justify-center rounded-full border text-xs font-semibold transition-colors ${
                              customDays.includes(value)
                                ? "border-neon/60 bg-neon/15 text-neon"
                                : "border-white/10 bg-white/[0.03] text-muted hover:border-white/25"
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <p className="text-xs leading-relaxed text-muted/70">
                {type === "work"
                  ? repeat === "never"
                    ? "Work tasks automatically roll over to today if left incomplete at midnight."
                    : "Repeating tasks stay on their own days — no rollover."
                  : "Routine tasks never roll over — missing one breaks your streak."}
              </p>

              {error && <p className="text-sm font-medium text-crimson">{error}</p>}
            </div>

            <motion.button
              whileTap={{ scale: 0.98 }}
              onClick={submit}
              disabled={saving}
              className="mt-auto rounded-xl bg-neon py-3 font-semibold text-black transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {saving ? "Saving…" : "Add task"}
            </motion.button>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
