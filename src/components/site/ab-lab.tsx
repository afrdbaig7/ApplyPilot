"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { FlaskConical, RefreshCcw, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Eyebrow, Reveal } from "./section-heading";

type Metrics = { sent: number; views: number; replies: number; calls: number };

const INITIAL = {
  a: { sent: 40, views: 18, replies: 2, calls: 1 } as Metrics,
  b: { sent: 40, views: 24, replies: 8, calls: 4 } as Metrics,
};

const VARIANT_META = {
  a: {
    name: "Variant A",
    style: "Duties resume",
    note: "“Responsible for handling weekly reports and vendor calls”",
    cls: "bg-muted text-muted-foreground",
  },
  b: {
    name: "Variant B",
    style: "Results resume",
    note: "“Built the weekly reporting pack 4 h faster; cut vendor delays 21→9 days”",
    cls: "bg-ink text-white",
  },
};

function randInt(lo: number, hi: number) {
  return Math.floor(lo + Math.random() * (hi - lo + 1));
}

function Bar({
  label,
  a,
  b,
  max,
  suffix,
}: {
  label: string;
  a: number;
  b: number;
  max: number;
  suffix?: string;
}) {
  return (
    <div>
      <div className="flex items-center justify-between font-mono text-[11px] text-muted-foreground">
        <span>{label}</span>
        <span>
          <span className="text-foreground/70">A {a}</span>
          <span className="mx-1.5 text-muted-foreground/40">·</span>
          <span className="font-medium text-teal">
            B {b}
            {suffix}
          </span>
        </span>
      </div>
      <div className="mt-1.5 space-y-1">
        <div className="h-2 rounded-full bg-muted">
          <motion.div
            className="h-full rounded-full bg-muted-foreground/45"
            animate={{ width: `${(a / Math.max(max, 1)) * 100}%` }}
            transition={{ duration: 0.5 }}
          />
        </div>
        <div className="h-2 rounded-full bg-muted">
          <motion.div
            className="h-full rounded-full bg-teal"
            animate={{ width: `${(b / Math.max(max, 1)) * 100}%` }}
            transition={{ duration: 0.5 }}
          />
        </div>
      </div>
    </div>
  );
}

export function AbLab() {
  const [data, setData] = React.useState(INITIAL);
  const [batches, setBatches] = React.useState(0);

  const runBatch = () => {
    setData((d) => ({
      a: {
        sent: d.a.sent + 50,
        views: d.a.views + randInt(16, 23),
        replies: d.a.replies + randInt(0, 2),
        calls: d.a.calls + randInt(0, 1),
      },
      b: {
        sent: d.b.sent + 50,
        views: d.b.views + randInt(24, 32),
        replies: d.b.replies + randInt(5, 9),
        calls: d.b.calls + randInt(2, 5),
      },
    }));
    setBatches((n) => n + 1);
  };

  const a = data.a;
  const b = data.b;
  const bWins = b.calls / Math.max(b.views, 1) > a.calls / Math.max(a.views, 1);
  const lift = Math.max(
    1,
    Math.round((b.calls / Math.max(a.calls, 1)) * 10) / 10
  );

  return (
    <section id="ablab" className="scroll-mt-24 py-20 lg:py-28">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <Reveal>
            <Eyebrow>Tool 4 · A/B Resume Lab</Eyebrow>
            <h2 className="mt-4 text-3xl font-semibold leading-[1.12] tracking-tight text-foreground sm:text-4xl">
              Stop guessing which resume works.{" "}
              <span className="serif-accent">Let recruiters vote.</span>
            </h2>
            <p className="mt-4 max-w-lg text-[17px] leading-relaxed text-muted-foreground">
              Send two honest variants of your resume to similar jobs for two
              weeks and Lab tracks what actually happens: who opens, who
              replies, who calls. The winner gets shipped, the loser retired —
              evidence, not vibes.
            </p>
            <ul className="mt-6 space-y-2.5 text-sm text-muted-foreground">
              <li className="flex gap-2.5">
                <FlaskConical className="mt-0.5 size-4 shrink-0 text-teal" />
                Same jobs, same weeks, same you — only the resume differs. That
                makes the comparison fair.
              </li>
              <li className="flex gap-2.5">
                <Trophy className="mt-0.5 size-4 shrink-0 text-teal" />
                Verdict updates live as batches come in; the losing variant is
                switched off automatically at the call-to-view threshold you
                set.
              </li>
              <li className="flex gap-2.5">
                <RefreshCcw className="mt-0.5 size-4 shrink-0 text-teal" />
                Press “run another batch” below to watch the gap widen — demo
                data, real behaviour.
              </li>
            </ul>
          </Reveal>

          <Reveal delay={0.12}>
            <div className="rounded-lg border border-border bg-white p-5 shadow-[0_4px_24px_rgba(14,21,23,0.06)] sm:p-6">
              <div className="grid grid-cols-2 gap-3">
                {(Object.keys(VARIANT_META) as ("a" | "b")[]).map((k) => (
                  <div
                    key={k}
                    className={
                      "rounded-lg border p-3.5 " +
                      (k === "b" && bWins
                        ? "border-teal/45 bg-accent/40"
                        : "border-border")
                    }
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold">
                        {VARIANT_META[k].name}
                      </span>
                      {k === "b" && bWins ? (
                        <Trophy className="size-3.5 text-amber-600" />
                      ) : null}
                    </div>
                    <span
                      className={
                        "mt-1.5 inline-block rounded-md px-2 py-0.5 font-mono text-[10px] font-medium " +
                        VARIANT_META[k].cls
                      }
                    >
                      {VARIANT_META[k].style}
                    </span>
                    <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
                      {VARIANT_META[k].note}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-5 space-y-4">
                <Bar
                  label="Recruiter views"
                  a={a.views}
                  b={b.views}
                  max={Math.max(a.views, b.views)}
                />
                <Bar
                  label="Replies"
                  a={a.replies}
                  b={b.replies}
                  max={Math.max(a.replies, b.replies, 5)}
                />
                <Bar
                  label="Callbacks"
                  a={a.calls}
                  b={b.calls}
                  max={Math.max(a.calls, b.calls, 5)}
                />
                <Bar
                  label="Calls per 100 views"
                  a={Math.round((a.calls / Math.max(a.views, 1)) * 100)}
                  b={Math.round((b.calls / Math.max(b.views, 1)) * 100)}
                  max={25}
                />
              </div>

              <div
                className={
                  "mt-5 flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-semibold " +
                  (bWins
                    ? "border-teal/35 bg-accent text-accent-foreground"
                    : "border-amber-300 bg-amber-50 text-amber-800")
                }
              >
                <Trophy className="size-4 shrink-0" />
                {bWins
                  ? `Variant B wins — ${lift}× the callbacks across ${a.sent + b.sent} applications. Ship B, retire A.`
                  : "Too close to call — keep both variants running."}
              </div>

              <Button
                onClick={runBatch}
                className="mt-4 w-full gap-2 rounded-lg bg-ink text-white hover:bg-ink/85"
              >
                <RefreshCcw className="size-4" />
                Run another batch of 50
                {batches > 0 ? ` (${batches} run)` : ""}
              </Button>
              <p className="mt-2 text-center font-mono text-[10px] italic text-muted-foreground/80">
                Interactive example — compare real Sent, Interview, and Offer counts per resume inside your workspace.
              </p>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
