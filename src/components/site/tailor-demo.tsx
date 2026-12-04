"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BadgeCheck, Check, ListTodo } from "lucide-react";
import { Eyebrow, MonoLabel, Reveal } from "./section-heading";

const JOBS = [
  {
    id: "monsoon",
    company: "Monsoon Pay",
    role: "Backend Engineer",
    keywords: ["Java", "Kafka", "AWS"],
    bullets: [
      {
        before: "Worked on backend APIs for orders",
        after: "Built the Java and Spring APIs behind the order service",
        kw: "Java",
      },
      {
        before: "Helped move order events to a queue",
        after: "Moved order events onto Kafka queues",
        kw: "Kafka",
      },
      {
        before: "Was part of the payments testing effort",
        after: "Shipped the test suite guarding the payments flow",
        kw: "payments",
      },
    ],
  },
  {
    id: "saffron",
    company: "Saffron Cloud",
    role: "Platform Engineer",
    keywords: ["AWS", "Terraform", "Kubernetes"],
    bullets: [
      {
        before: "Worked on backend APIs for orders",
        after: "Ran order services on AWS across 3 regions",
        kw: "AWS",
      },
      {
        before: "Helped move order events to a queue",
        after: "Wrote Terraform modules for the event pipeline",
        kw: "Terraform",
      },
      {
        before: "Was part of the payments testing effort",
        after: "Hardened payments deploys with Kubernetes canaries",
        kw: "Kubernetes",
      },
    ],
  },
];

const KEPT = ["Your photo", "Your fonts", "Your colours", "Your layout"];

export function TailorDemo() {
  const [jobIdx, setJobIdx] = React.useState(0);
  const job = JOBS[jobIdx];

  return (
    <section
      id="tailor"
      className="scroll-mt-24 border-y border-border bg-muted/50 py-20 lg:py-28"
    >
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto flex max-w-3xl flex-col items-center gap-4 text-center">
          <Eyebrow>Resume tailoring</Eyebrow>
          <h2 className="text-3xl font-semibold leading-[1.12] tracking-tight text-foreground sm:text-4xl lg:text-[2.8rem]">
            Same resume. Every job’s keywords.{" "}
            <span className="serif-accent">Your design untouched.</span>
          </h2>
          <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Switch the job below and watch the same experience rewrite itself
            in that job’s language — right on its own line, so you keep what
            you like.
          </p>
        </Reveal>

        <div className="mt-12 grid items-start gap-5 lg:grid-cols-[1fr_1.15fr]">
          {/* job picker + keywords */}
          <Reveal className="flex flex-col gap-5">
            <div className="rounded-lg border border-border bg-white p-6">
              <MonoLabel className="uppercase tracking-[0.12em]">
                Pick the job you’re chasing
              </MonoLabel>
              <div className="mt-3 flex flex-col gap-2">
                {JOBS.map((j, i) => (
                  <button
                    key={j.id}
                    onClick={() => setJobIdx(i)}
                    className={
                      "flex items-center justify-between rounded-lg border px-4 py-3 text-left transition-all " +
                      (i === jobIdx
                        ? "border-teal/55 bg-accent/50"
                        : "border-border bg-white hover:border-teal/35")
                    }
                    aria-pressed={i === jobIdx}
                  >
                    <span>
                      <span className="block text-sm font-semibold">{j.role}</span>
                      <span className="text-xs text-muted-foreground">
                        {j.company}
                      </span>
                    </span>
                    {i === jobIdx ? (
                      <BadgeCheck className="size-5 text-teal" />
                    ) : (
                      <span className="rounded-md border border-border px-2 py-0.5 font-mono text-[10px] font-medium text-muted-foreground">
                        TAILOR
                      </span>
                    )}
                  </button>
                ))}
              </div>
              <div className="mt-4 rounded-lg bg-muted p-3.5">
                <MonoLabel>Keywords the ATS is hunting for</MonoLabel>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {job.keywords.map((k) => (
                    <span
                      key={k}
                      className="rounded-md bg-accent px-2.5 py-1 font-mono text-[11px] font-medium text-accent-foreground"
                    >
                      {k}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-white p-6">
              <p className="text-sm font-semibold">
                Everything you designed, kept
              </p>
              <ul className="mt-3 space-y-2">
                {KEPT.map((k) => (
                  <li
                    key={k}
                    className="flex items-center gap-2 text-sm text-muted-foreground"
                  >
                    <span className="grid size-5 place-items-center rounded-md bg-accent">
                      <Check className="size-3 text-teal" />
                    </span>
                    {k}{" "}
                    <span className="font-semibold text-foreground">kept ✓</span>
                  </li>
                ))}
                <li className="flex items-center gap-2 text-sm text-muted-foreground">
                  <span className="grid size-5 place-items-center rounded-md bg-accent">
                    <Check className="size-3 text-teal" />
                  </span>
                  Only the words{" "}
                  <span className="font-semibold text-foreground">
                    change, per job
                  </span>
                </li>
              </ul>
              <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
                Working from a PDF instead? We set it in a clean, ATS-friendly
                template — your content, readable by every parser.
              </p>
            </div>
          </Reveal>

          {/* resume mock */}
          <Reveal delay={0.12}>
            <div className="rounded-lg border border-border bg-white p-6 shadow-[0_4px_24px_rgba(14,21,23,0.06)] sm:p-7">
              <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
                <div className="flex items-center gap-3.5">
                  <span className="grid size-12 place-items-center rounded-lg bg-ink text-base font-medium text-white">
                    RI
                  </span>
                  <div>
                    <p className="text-lg font-semibold leading-tight">
                      Rohan Iyer
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Software engineer · Bengaluru
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1 font-mono text-[11px] font-medium text-accent-foreground">
                  <ListTodo className="size-3.5" />
                  TAILORED ✓
                </span>
              </div>

              <div className="pt-4">
                <MonoLabel>Experience — SDE, Kitebird Retail · 2022 to now</MonoLabel>
                <ul className="mt-3 space-y-3">
                  <AnimatePresence initial={false}>
                    {job.bullets.map((b, i) => {
                      const [head, tail] = b.after.split(b.kw);
                      return (
                        <motion.li
                          key={`${job.id}-${i}`}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ delay: i * 0.07, duration: 0.3 }}
                          className="text-sm leading-relaxed"
                        >
                          <span className="mr-2 inline-block h-1.5 w-1.5 rounded-full bg-teal align-middle" />
                          {head}
                          <mark className="rounded-sm bg-accent px-1 font-semibold text-accent-foreground">
                            {b.kw}
                          </mark>
                          {tail}
                          <span className="mt-1 block text-[11px] text-muted-foreground line-through decoration-red-400/60">
                            was: {b.before}
                          </span>
                        </motion.li>
                      );
                    })}
                  </AnimatePresence>
                </ul>

                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="rounded-lg border border-border p-3.5">
                    <MonoLabel>Skills</MonoLabel>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {job.keywords.map((k, i) => (
                        <motion.span
                          key={k}
                          initial={{ opacity: 0, scale: 0.85 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: 0.15 + i * 0.08 }}
                          className={
                            "rounded-md border px-2 py-0.5 text-[11px] font-medium " +
                            (i === 0
                              ? "border-teal/40 bg-accent text-accent-foreground"
                              : "border-border text-foreground/80")
                          }
                        >
                          {k}
                        </motion.span>
                      ))}
                    </div>
                  </div>
                  <div className="rounded-lg border border-border p-3.5">
                    <MonoLabel>Education</MonoLabel>
                    <p className="mt-2 text-[11px] leading-relaxed text-foreground/80">
                      B.Tech, Computer Science · 2018–2022
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Untouched — we never touch dates or credentials.
                    </p>
                  </div>
                </div>
              </div>

              <p className="mt-5 rounded-lg bg-muted p-3.5 text-[11px] leading-relaxed text-muted-foreground">
                <span className="font-semibold text-foreground">The rule:</span>{" "}
                ApplyPilot works from what you have really done and never
                invents an employer, a role, a date or a credential. Every edit
                is shown on its line, and every tailored version is saved with
                the job it went to.
              </p>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
