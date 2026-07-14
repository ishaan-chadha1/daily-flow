// Wipes the tasks table and seeds the weekly schedule.
// Run from the project root: node scripts/seed-schedule.mjs
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";

// Minimal .env.local parser (no dotenv dependency).
const env = Object.fromEntries(
  readFileSync(new URL("../.env.local", import.meta.url), "utf8")
    .split("\n")
    .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]),
);

const supabase = createClient(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
);

// The weekly schedule. days uses JS getDay(): 0=Sun .. 6=Sat.
const SCHEDULE = [
  { title: "Wake up + Fajr + Bathroom", rule: "daily",            start: "05:00", end: "05:30" },
  { title: "CYCLE + RUN",               rule: "days:0,2,3,4,5,6", start: "06:00", end: "08:00" }, // every day except Monday
  { title: "CS Python Lab",             rule: "days:1",           start: "07:00", end: "09:00" }, // Monday
  { title: "EL Power&NS Lab",           rule: "days:3",           start: "09:00", end: "11:00", description: "Check Record+OB" }, // Wednesday
  { title: "EL Micro Lab",              rule: "days:4",           start: "13:50", end: "16:30" }, // Thursday
  { title: "CS Networks Lab",           rule: "days:6",           start: "09:00", end: "11:00" }, // Saturday
  { title: "SWIM",                      rule: "daily",            start: "19:00", end: "20:00" },
];

function ruleMatches(rule, date) {
  if (rule === "daily") return true;
  return rule.slice(5).split(",").map(Number).includes(date.getDay());
}

/** First date from today onward that matches the rule, as yyyy-MM-dd local. */
function anchorDate(rule) {
  const d = new Date();
  for (let i = 0; i < 7; i++) {
    if (ruleMatches(rule, d)) {
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
        d.getDate(),
      ).padStart(2, "0")}`;
    }
    d.setDate(d.getDate() + 1);
  }
  throw new Error(`Rule never matches: ${rule}`);
}

const { count } = await supabase.from("tasks").select("*", { count: "exact", head: true });
console.log(`Deleting ${count} existing tasks…`);
const { error: delErr } = await supabase.from("tasks").delete().not("id", "is", null);
if (delErr) throw delErr;

const rows = SCHEDULE.map((s) => ({
  title: s.title,
  description: s.description ?? null,
  type: "routine",
  is_completed: false,
  due_date: anchorDate(s.rule),
  time_slot_start: s.start,
  time_slot_end: s.end,
  recurrence_rule: s.rule,
  allow_rollover: false,
  skipped: false,
}));

const { data, error } = await supabase.from("tasks").insert(rows).select("title, due_date");
if (error) throw error;
console.log("Seeded:");
for (const r of data) console.log(`  ${r.due_date}  ${r.title}`);
console.log("Done. Open the app — the week fills itself in from these anchors.");
