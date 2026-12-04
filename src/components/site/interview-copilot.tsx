"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronDown,
  Lightbulb,
  ListChecks,
  ScanSearch,
  PencilLine,
  Timer,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Eyebrow, MonoLabel, Reveal } from "./section-heading";

/* -------------------------------------------------------------- data   */

type Q = { q: string; tip: string; kind: "technical" | "behavioral" | "company" };

const BANK: { kws: string[]; q: Q }[] = [
  {
    kws: ["sql", "query", "database"],
    q: {
      q: "Given an orders table, how would you find customers who bought twice within 30 days — and kept buying after?",
      tip: "Say your window functions out loud: ROW_NUMBER over the customer, DATEDIFF between orders, then filter the repeaters. End with the business question you'd ask next.",
      kind: "technical",
    },
  },
  {
    kws: ["excel", "power bi", "dashboard", "report"],
    q: {
      q: "Your weekly Excel report breaks every Monday. How do you future-proof it?",
      tip: "Named Tables + Power Query, never hand-edited ranges. Mention the last time a report broke and what you changed so it couldn't again.",
      kind: "technical",
    },
  },
  {
    kws: ["churn", "retention", "cohort"],
    q: {
      q: "Churn jumped 3 points this month. What are the first three things you check?",
      tip: "1) Did the definition change? 2) Did cohort mix shift (one big account leaving)? 3) Is it a real behaviour change or a data pipeline gap. In that order.",
      kind: "technical",
    },
  },
  {
    kws: ["funnel", "conversion", "activation"],
    q: {
      q: "Signup-to-activation sits at 22%. Where do you look for the biggest win?",
      tip: "Find the single largest drop-off step, then ask whether intent mismatch — not design — is the cause. Bring one experiment you'd run this week.",
      kind: "technical",
    },
  },
  {
    kws: ["kafka", "queue", "event"],
    q: {
      q: "Order events are lagging four minutes behind. What do you check first?",
      tip: "Consumer lag per partition first, then partition skew from a bad key, then poison messages. Name a monitoring metric you'd alert on.",
      kind: "technical",
    },
  },
  {
    kws: ["python", "notebook", "script"],
    q: {
      q: "You inherit a 900-line notebook that runs the nightly job. What do you do in week one?",
      tip: "Tests and logging before any refactor — you can't refactor what you can't verify. Say that sentence; it lands well.",
      kind: "technical",
    },
  },
  {
    kws: ["java", "spring", "api"],
    q: {
      q: "A payment API times out 1% of the time. How do you hunt it down?",
      tip: "Reproduce with the trace IDs of the failed 1%, then follow one request across services. Commit to a hypothesis instead of listing tools.",
      kind: "technical",
    },
  },
  {
    kws: ["aws", "cloud", "devops", "kubernetes"],
    q: {
      q: "Your cloud bill doubled last month. Where do you look first?",
      tip: "Top three services by cost delta, then idle resources and one forgotten region. Candidates who mention tagging always sound senior.",
      kind: "technical",
    },
  },
  {
    kws: ["vendor", "supplier", "procurement"],
    q: {
      q: "A vendor keeps missing SLAs and owns 30% of your volume. Walk me through your plan.",
      tip: "Data before emotion: show the miss trend, agree a joint fix plan with dates, and keep a credible second-source option warm.",
      kind: "technical",
    },
  },
  {
    kws: ["sla", "logistics", "operations", "ops"],
    q: {
      q: "First-mile SLA slipped from 96% to 88%. What's your response?",
      tip: "Segment the misses before touching the process: which hubs, which hours, which clients. Process changes come after the segmentation.",
      kind: "technical",
    },
  },
];

const BEHAVIORAL: Q[] = [
  {
    q: "Tell me about a project that slipped — and what it cost. What did you change afterwards?",
    tip: "STAR with a real stake: Situation, Task, Action, Result. The panel is testing honesty under pressure, not perfection.",
    kind: "behavioral",
  },
  {
    q: "Describe a time you disagreed with your manager. How did it end?",
    tip: "Show the pushback was data, not ego — and that you committed fully once the call was made either way.",
    kind: "behavioral",
  },
  {
    q: "What's the hardest feedback you've ever taken? What did you do with it?",
    tip: "Pick one specific piece of feedback, name the behaviour change, and give the result from after the change.",
    kind: "behavioral",
  },
];

const COMPANY: Q[] = [
  {
    q: "Why this company, in one honest minute?",
    tip: "Name one thing they ship that you genuinely use or admire — specific beats flattering.",
    kind: "company",
  },
  {
    q: "Walk me through a project here you'd redo, given what you know now.",
    tip: "Shows reflection plus respect for their context. Keep it a project, not a complaint.",
    kind: "company",
  },
];

const DEFAULT_JD = `Analytics Associate — Neelgiri Health (Bengaluru)
You will build weekly dashboards in Power BI and Excel, run churn and cohort analysis on patient orders, and own the signup funnel report for the ops team. SQL required.`;

function pickQuestions(jd: string): Q[] {
  const t = jd.toLowerCase();
  const matched = BANK.filter((b) => b.kws.some((k) => t.includes(k))).map(
    (b) => b.q
  );
  const shuffledTail = BEHAVIORAL.slice(1, 3);
  return [
    ...matched.slice(0, 3),
    ...shuffledTail,
    BEHAVIORAL[0],
    COMPANY[0],
  ].slice(0, 6);
}

/* ---------------------------------------------------------------- view  */

const KIND_STYLES: Record<Q["kind"], string> = {
  technical: "bg-accent text-accent-foreground border-teal/30",
  behavioral: "bg-amber-50 text-amber-800 border-amber-300",
  company: "bg-[#efedff] text-[#4535c2] border-[#4535c2]/25",
};

export function InterviewCopilot({ initialText = DEFAULT_JD }: { initialText?: string }) {
  const [jd, setJd] = React.useState(initialText);
  const [questions, setQuestions] = React.useState<Q[] | null>(null);
  const [openTip, setOpenTip] = React.useState<number | null>(null);
  const [round, setRound] = React.useState<{ idx: number; left: number } | null>(
    null
  );

  const roundActive = round !== null;
  const roundIdx = round?.idx ?? -1;
  React.useEffect(() => {
    if (!roundActive) return;
    const t = setInterval(() => {
      setRound((r) => (r && r.left > 0 ? { ...r, left: r.left - 1 } : r));
    }, 1000);
    return () => clearInterval(t);
  }, [roundActive, roundIdx]);

  const generate = () => {
    setQuestions(pickQuestions(jd));
    setOpenTip(null);
    setRound(null);
  };

  const startRound = () => {
    if (!questions) return;
    setRound({ idx: 0, left: 90 });
    setOpenTip(null);
  };

  return (
    <section id="interview" className="scroll-mt-24 py-20 lg:py-28">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          {/* demo panel first on desktop for rhythm change */}
          <Reveal className="order-2 lg:order-1" delay={0.12}>
            <div className="rounded-lg border border-border bg-white p-5 shadow-[0_4px_24px_rgba(14,21,23,0.06)] sm:p-6">
              <div className="flex items-center justify-between">
                <MonoLabel className="uppercase tracking-[0.12em]">
                  Paste any job description
                </MonoLabel>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 rounded-md text-xs text-muted-foreground hover:text-foreground"
                  onClick={() => {
                    setJd(DEFAULT_JD);
                    setQuestions(null);
                  }}
                >
                  Reset
                </Button>
              </div>
              <Textarea
                value={jd}
                maxLength={30000} onChange={(e) => {setJd(e.target.value); setRound(null); setQuestions(null);}}
                className="thin-scroll mt-3 min-h-[110px] resize-none rounded-lg border-border bg-white text-xs leading-relaxed focus-visible:ring-teal/40"
                aria-label="Job description"
              />
              <Button
                onClick={generate} disabled={jd.trim().length < 20}
                className="mt-3 w-full gap-2 rounded-lg bg-ink text-white hover:bg-ink/85"
              >
                <PencilLine className="size-4" />
                Generate practice questions
              </Button>

              <div className="mt-4 min-h-[300px] rounded-lg border border-border bg-muted/50 p-4">
                {round ? (
                  <div className="flex h-full flex-col">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 rounded-md bg-accent px-2.5 py-1 font-mono text-[11px] font-medium text-accent-foreground">
                        <Timer className="size-3.5" />
                        Mock round — question {round.idx + 1} of{" "}
                        {questions!.length}
                      </span>
                      <span
                        className={
                          "font-mono text-lg font-medium tabular-nums " +
                          (round.left <= 15 ? "text-red-600" : "text-foreground")
                        }
                      >
                        {Math.floor(round.left / 60)}:
                        {String(round.left % 60).padStart(2, "0")}
                      </span>
                    </div>
                    <AnimatePresence mode="wait">
                      <motion.p
                        key={round.idx}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        className="mt-4 flex-1 text-base font-semibold leading-relaxed"
                      >
                        {questions![round.idx].q}
                      </motion.p>
                    </AnimatePresence>
                    {openTip === round.idx ? (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="mt-3 flex gap-2 rounded-lg bg-amber-50 p-3 text-[11px] leading-relaxed text-amber-900"
                      >
                        <Lightbulb className="mt-0.5 size-3.5 shrink-0" />
                        {questions![round.idx].tip}
                      </motion.div>
                    ) : null}
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 rounded-md text-xs shadow-none hover:bg-muted"
                        onClick={() => setOpenTip(round.idx)}
                        disabled={openTip === round.idx}
                      >
                        Reveal the tip
                      </Button>
                      <Button
                        size="sm"
                        className="h-8 rounded-md bg-ink text-xs text-white hover:bg-ink/85"
                        onClick={() => {
                          if (round.idx + 1 >= questions!.length) {
                            setRound(null);
                            setOpenTip(null);
                          } else {
                            setRound({ idx: round.idx + 1, left: 90 });
                            setOpenTip(null);
                          }
                        }}
                      >
                        {round.idx + 1 >= questions!.length
                          ? "Finish round"
                          : "Next question"}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 gap-1 rounded-md text-xs"
                        onClick={() => setRound(null)}
                      >
                        <XCircle className="size-3.5" />
                        Exit
                      </Button>
                    </div>
                  </div>
                ) : questions ? (
                  <div className="space-y-2">
                    {questions.map((q, i) => (
                      <motion.div
                        key={q.q}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.08 }}
                        className="overflow-hidden rounded-lg border border-border bg-white"
                      >
                        <button
                          onClick={() => setOpenTip(openTip === i ? null : i)}
                          className="flex w-full items-start justify-between gap-3 p-3 text-left"
                          aria-expanded={openTip === i}
                        >
                          <span className="flex-1">
                            <span
                              className={
                                "mb-1.5 inline-block rounded-md border px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wide " +
                                KIND_STYLES[q.kind]
                              }
                            >
                              {q.kind}
                            </span>
                            <span className="block text-xs font-semibold leading-relaxed">
                              {q.q}
                            </span>
                          </span>
                          <ChevronDown
                            className={
                              "mt-1 size-4 shrink-0 text-muted-foreground transition-transform " +
                              (openTip === i ? "rotate-180" : "")
                            }
                          />
                        </button>
                        <AnimatePresence>
                          {openTip === i ? (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.22 }}
                            >
                              <div className="flex gap-2 border-t border-border bg-amber-50/60 p-3 text-[11px] leading-relaxed text-foreground/80">
                                <Lightbulb className="mt-0.5 size-3.5 shrink-0 text-amber-600" />
                                {q.tip}
                              </div>
                            </motion.div>
                          ) : null}
                        </AnimatePresence>
                      </motion.div>
                    ))}
                    <Button
                      onClick={startRound}
                      className="mt-2 w-full gap-2 rounded-lg bg-ink text-white hover:bg-ink/85"
                      size="sm"
                    >
                      <Timer className="size-3.5" />
                      Start a 90-second mock round
                    </Button>
                  </div>
                ) : (
                  <div className="grid h-full min-h-[260px] place-items-center px-4 text-center text-xs leading-relaxed text-muted-foreground">
                    ApplyPilot reads the description, pulls out the skills it
                    names, and selects practice questions you might
                    face — technical, behavioural and company. Press the button
                    to see it work.
                  </div>
                )}
              </div>
            </div>
          </Reveal>

          <Reveal className="order-1 lg:order-2">
            <Eyebrow>Tool 2 · Interview Practice</Eyebrow>
            <h2 className="mt-4 text-3xl font-semibold leading-[1.12] tracking-tight text-foreground sm:text-4xl">
              The application got you the call.{" "}
              <span className="serif-accent">Practice for the conversation.</span>
            </h2>
            <p className="mt-4 max-w-lg text-[17px] leading-relaxed text-muted-foreground">
              From the same job description you just applied to, ApplyPilot
              selects questions to practice — they come
              straight from the skills the job names — and coaches the shape of
              a strong answer for each.
            </p>
            <ul className="mt-6 space-y-2.5 text-sm text-muted-foreground">
              <li className="flex gap-2.5">
                <ListChecks className="mt-0.5 size-4 shrink-0 text-teal" />
                Six questions per job: technical from the JD, behavioural from
                a practice bank, plus a question about the employer.
              </li>
              <li className="flex gap-2.5">
                <Lightbulb className="mt-0.5 size-4 shrink-0 text-teal" />
                Every question carries an answer tip — the move that makes the
                panel nod.
              </li>
              <li className="flex gap-2.5">
                <Timer className="mt-0.5 size-4 shrink-0 text-teal" />
                Mock round: one question at a time, 90 seconds, out loud. 
              </li>
            </ul>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
