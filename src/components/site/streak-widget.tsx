"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  Check,
  Flame,
  FolderCheck,
  PenLine,
  Send,
  Zap,
} from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { Eyebrow, MonoLabel, Reveal } from "./section-heading";

/* -------------------------------------------------------------- model  */

const KEY = "applypilot-streak-v1";

type Store = { xp: number; days: Record<string, string[]> };

const TASKS = [
  { id: "tailor", label: "Tailor one resume", xp: 25, icon: PenLine },
  { id: "apply", label: "Send one application", xp: 40, icon: Send },
  { id: "followup", label: "Follow up on one application", xp: 15, icon: FolderCheck },
];

const PERFECT_BONUS = 100;

function isoDay(d: Date) {
  return d.toISOString().slice(0, 10);
}

function emptyStore(): Store {
  return { xp: 0, days: {} };
}

function loadStore(): Store {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptyStore();
    const parsed = JSON.parse(raw) as Store;
    if (typeof parsed.xp !== "number" || typeof parsed.days !== "object")
      return emptyStore();
    return parsed;
  } catch {
    return emptyStore();
  }
}

function streakOf(days: Record<string, string[]>, today: string) {
  let streak = 0;
  const d = new Date(today);
  // if today has nothing yet, start counting from yesterday
  if (!(days[isoDay(d)]?.length)) d.setDate(d.getDate() - 1);
  while (days[isoDay(d)]?.length) {
    streak += 1;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

/* ---------------------------------------------------------------- view  */

const DAY_INITIALS = ["S", "M", "T", "W", "T", "F", "S"];

export function StreakWidget() {
  const { toast } = useToast();
  const [store, setStore] = React.useState<Store | null>(null);
  const [today, setToday] = React.useState<string>("");
  const [week, setWeek] = React.useState<
    { day: string; initial: string; count: number; isToday: boolean }[]
  >([]);

  React.useEffect(() => {
    const now = new Date();
    const todayIso = isoDay(now);
    setToday(todayIso);
    const s = loadStore();
    setStore(s);
    const w: typeof week = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const iso = isoDay(d);
      w.push({
        day: iso,
        initial: DAY_INITIALS[d.getDay()],
        count: s.days[iso]?.length ?? 0,
        isToday: iso === todayIso,
      });
    }
    setWeek(w);
  }, []);

  const persist = (next: Store) => {
    setStore(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* private mode — session only */
    }
    setWeek((w) =>
      w.map((d) =>
        d.day === today
          ? { ...d, count: next.days[today]?.length ?? 0 }
          : d
      )
    );
  };

  const toggleTask = (taskId: string, xp: number) => {
    if (!store || !today) return;
    const current = [...(store.days[today] ?? [])];
    const has = current.includes(taskId);

    let xpDelta = has ? -xp : xp;
    const nextTasks = has
      ? current.filter((t) => t !== taskId)
      : [...current, taskId];

    // perfect-day bonus logic
    const hadBonus = current.includes("bonus");
    const taskCount = nextTasks.filter(
      (t) => t !== "bonus" && TASKS.some((x) => x.id === t)
    ).length;

    if (!hadBonus && taskCount === TASKS.length) {
      nextTasks.push("bonus");
      xpDelta += PERFECT_BONUS;
    } else if (hadBonus && taskCount < TASKS.length) {
      const bi = nextTasks.indexOf("bonus");
      if (bi >= 0) nextTasks.splice(bi, 1);
      xpDelta -= PERFECT_BONUS;
    }

    persist({
      xp: Math.max(0, store.xp + xpDelta),
      days: { ...store.days, [today]: nextTasks },
    });

    if (!has) {
      toast({
        title: `+${xp} XP — ${taskId === "apply" ? "application sent" : "progress logged"}`,
        description:
          taskCount === TASKS.length
            ? `Perfect day! +${PERFECT_BONUS} bonus XP. The streak is alive.`
            : "Keep the loop going: tailor, send, follow up.",
      });
    }
  };

  const todayTasks = (store?.days[today] ?? []) as string[];
  const xp = store?.xp ?? 0;
  const level = Math.floor(xp / 400) + 1;
  const levelProgress = (xp % 400) / 4; // percent
  const streak = today ? streakOf(store?.days ?? {}, today) : 0;

  return (
    <section
      id="streaks"
      className="scroll-mt-24 border-y border-border bg-muted/50 py-20 lg:py-28"
    >
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <Reveal>
            <Eyebrow>Tool 5 · Daily Streaks</Eyebrow>
            <h2 className="mt-4 text-3xl font-semibold leading-[1.12] tracking-tight text-foreground sm:text-4xl">
              The hunt is a marathon.{" "}
              <span className="serif-accent">So we made it a game.</span>
            </h2>
            <p className="mt-4 max-w-lg text-[17px] leading-relaxed text-muted-foreground">
              The people who get hired aren’t the ones who applied 80 times in
              one manic weekend — they’re the ones who never broke the loop.
              Streaks turns that loop into three small checkboxes a day, with
              XP, levels and a flame you’ll guard like your password.
            </p>
            <ul className="mt-6 space-y-2.5 text-sm text-muted-foreground">
              <li className="flex gap-2.5">
                <Flame className="mt-0.5 size-4 shrink-0 text-teal" />
                Do any task to keep the day alive; do all three for a
                perfect-day bonus of {PERFECT_BONUS} XP.
              </li>
              <li className="flex gap-2.5">
                <Zap className="mt-0.5 size-4 shrink-0 text-teal" />
                XP unlocks streak bonuses in Pro — double XP, freeze tokens
                for sick days, and a weekly recap of what moved.
              </li>
              <li className="flex gap-2.5">
                <Check className="mt-0.5 size-4 shrink-0 text-teal" />
                This one saves in your browser — try it, refresh, it remembers.
              </li>
            </ul>
          </Reveal>

          <Reveal delay={0.12}>
            <div className="rounded-lg border border-border bg-white p-5 shadow-[0_4px_24px_rgba(14,21,23,0.06)] sm:p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="grid size-12 place-items-center rounded-lg bg-orange-100">
                    <Flame className="size-6 text-orange-600" />
                  </span>
                  <div>
                    <p className="text-xl font-semibold leading-none">
                      {streak} {streak === 1 ? "day" : "days"} streak
                    </p>
                    <p className="mt-1 font-mono text-xs text-muted-foreground">
                      Level {level} · {xp} XP total
                    </p>
                  </div>
                </div>
                <span className="rounded-md bg-accent px-2.5 py-1 font-mono text-[11px] font-medium text-accent-foreground">
                  +{PERFECT_BONUS} perfect-day bonus
                </span>
              </div>

              {/* week strip */}
              <div className="mt-5 flex items-end justify-between rounded-lg border border-border bg-muted/50 px-4 py-3.5">
                {week.map((d, i) => (
                  <div
                    key={d.day}
                    className="flex flex-col items-center gap-1.5"
                  >
                    <motion.span
                      initial={false}
                      animate={{
                        scale: d.isToday ? 1.15 : 1,
                      }}
                      className={
                        "grid size-8 place-items-center rounded-full text-[10px] font-semibold transition-colors " +
                        (d.count > 0
                          ? "bg-teal text-white"
                          : d.isToday
                            ? "border-2 border-dashed border-teal/60 text-teal"
                            : "bg-muted text-muted-foreground")
                      }
                      title={d.day}
                    >
                      {d.count > 0 ? (
                        <Flame className="size-3.5" />
                      ) : (
                        d.initial
                      )}
                    </motion.span>
                    <span
                      className={
                        "text-[10px] font-medium " +
                        (d.isToday ? "text-teal" : "text-muted-foreground")
                      }
                    >
                      {i === 6 ? "Today" : d.initial}
                    </span>
                  </div>
                ))}
              </div>

              {/* today's tasks */}
              <div className="mt-5 space-y-2">
                <MonoLabel className="uppercase tracking-[0.12em]">
                  Today’s loop
                </MonoLabel>
                {TASKS.map((t) => {
                  const done = todayTasks.includes(t.id);
                  return (
                    <label
                      key={t.id}
                      className={
                        "flex cursor-pointer items-center gap-3 rounded-lg border px-4 py-3 transition-colors " +
                        (done
                          ? "border-teal/40 bg-accent/50"
                          : "border-border bg-white hover:border-teal/25")
                      }
                    >
                      <Checkbox
                        checked={done}
                        onCheckedChange={() => toggleTask(t.id, t.xp)}
                        aria-label={t.label}
                        className="data-[state=checked]:border-teal data-[state=checked]:bg-teal data-[state=checked]:text-white"
                      />
                      <t.icon
                        className={
                          "size-4 " +
                          (done ? "text-teal" : "text-muted-foreground")
                        }
                      />
                      <span
                        className={
                          "flex-1 text-sm font-medium " +
                          (done ? "line-through opacity-70" : "")
                        }
                      >
                        {t.label}
                      </span>
                      <span
                        className={
                          "font-mono text-[11px] font-medium " +
                          (done ? "text-teal" : "text-muted-foreground")
                        }
                      >
                        {done ? `+${t.xp} XP ✓` : `+${t.xp} XP`}
                      </span>
                    </label>
                  );
                })}
              </div>

              {/* XP bar */}
              <div className="mt-5">
                <div className="flex items-center justify-between font-mono text-[11px] text-muted-foreground">
                  <span>Level {level}</span>
                  <span>
                    {400 - (xp % 400)} XP to level {level + 1}
                  </span>
                </div>
                <div className="mt-1.5 h-2.5 rounded-full bg-muted">
                  <motion.div
                    className="h-full rounded-full bg-teal"
                    initial={false}
                    animate={{ width: `${Math.min(100, levelProgress)}%` }}
                    transition={{ duration: 0.5 }}
                  />
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
