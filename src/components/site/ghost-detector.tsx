"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  CircleAlert,
  CircleHelp,
  Loader2,
  ScanSearch,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Eyebrow, Reveal } from "./section-heading";

/* -------------------------------------------------------------- data   */

type Status = "pass" | "fail" | "unknown";

type Check = { key: string; label: string; weight: number };

const CHECKS: Check[] = [
  { key: "fee", label: "No fee, deposit or “kit” asked of you", weight: 24 },
  { key: "salary", label: "Pay range is listed", weight: 16 },
  { key: "fresh", label: "Posted within the last 30 days", weight: 14 },
  { key: "domain", label: "Applies on the company’s own site or an ATS", weight: 12 },
  { key: "skills", label: "Concrete skills and duties are named", weight: 12 },
  { key: "hype", label: "No “rockstar”, “unlimited earnings” hype", weight: 10 },
  { key: "contact", label: "Real company contact — not a free inbox", weight: 7 },
  { key: "title", label: "The title says what the job actually is", weight: 5 },
];

type Posting = {
  id: string;
  title: string;
  company: string;
  meta: string;
  lines: string[];
  truth: Record<string, Status>;
};

const POSTINGS: Posting[] = [
  {
    id: "good",
    title: "Platform Engineer",
    company: "Saffron Cloud",
    meta: "Hyderabad · Posted 5 days ago",
    lines: [
      "₹28–38 LPA · Full-time",
      "Go, Kubernetes and Terraform across 3 regions",
      "4-stage loop: screen → coding → system design → team",
      "Apply at saffroncloud.io/careers",
    ],
    truth: {
      fee: "pass",
      salary: "pass",
      fresh: "pass",
      domain: "pass",
      skills: "pass",
      hype: "pass",
      contact: "pass",
      title: "pass",
    },
  },
  {
    id: "sketchy",
    title: "Business Development ROCKSTAR!!",
    company: "GlobalTech Ventures",
    meta: "Anywhere · Posted 93 days ago",
    lines: [
      "Unlimited earnings — top performers make ₹1L a week",
      "Duties: anything as assigned by the manager",
      "No experience needed — we train you in 2 days",
      "Send resume to careers.usa.global@gmail.com",
      "Refundable registration fee of ₹2,500 after your first payout",
    ],
    truth: {
      fee: "fail",
      salary: "fail",
      fresh: "fail",
      domain: "fail",
      skills: "fail",
      hype: "fail",
      contact: "fail",
      title: "fail",
    },
  },
  {
    id: "mixed",
    title: "Growth Associate",
    company: "Bluepeak Labs",
    meta: "Remote · Posted 41 days ago",
    lines: [
      "₹6–9 LPA for the right candidate",
      "Run paid campaigns, influencer outreach and reporting",
      "1–3 years experience; Excel and Canva a must",
      "DM us on Instagram or write to hr.bluepeak@outlook.com",
    ],
    truth: {
      fee: "pass",
      salary: "pass",
      fresh: "fail",
      domain: "fail",
      skills: "pass",
      hype: "pass",
      contact: "fail",
      title: "pass",
    },
  },
];

/* ------------------------------------------------------- heuristic scan */

function scanCustom(text: string): Record<string, Status> {
  const t = text.toLowerCase();
  const salary = /(₹|\d+\s*(lpa|lakh|k)\b|per month|per annum)/.test(t);
  const fee = /\b(application fee|registration fee|upfront payment|security deposit|kit cost)\b/.test(t);
  const inbox = /(gmail|yahoo|hotmail|outlook)\.(com|co)/.test(t);
  const hype =
    /(rockstar|ninja|guru|unlimited earning|earn big|make \d+k a week|urgent hiring!!)/.test(
      t
    );
  const duties = /(responsibilities|you will|duties|own|run|build|manage)/.test(
    t
  );
  const vagueTitle =
    /(rockstar|ninja|guru|!!|opportunity|work from home job)/.test(t) ||
    t.length < 12;
  return {
    fee: fee ? "fail" : "pass",
    salary: salary ? "pass" : "fail",
    fresh: "unknown",
    domain: "unknown",
    skills: duties ? "pass" : "fail",
    hype: hype ? "fail" : "pass",
    contact: inbox ? "fail" : "unknown",
    title: vagueTitle ? "fail" : "pass",
  };
}

function scoreOf(truth: Record<string, Status>) {
  let earned = 0;
  let total = 0;
  for (const c of CHECKS) {
    const s = truth[c.key];
    if (s === "unknown") continue;
    total += c.weight;
    if (s === "pass") earned += c.weight;
  }
  return Math.round((earned / Math.max(total, 1)) * 100);
}

function verdictOf(score: number) {
  if (score >= 80)
    return {
      tone: "text-accent-foreground",
      bg: "bg-accent border-teal/35",
      icon: ShieldCheck,
      label: "Looks real — worth your evening",
    };
  if (score >= 50)
    return {
      tone: "text-amber-800",
      bg: "bg-amber-50 border-amber-300",
      icon: CircleAlert,
      label: "Mixed signals — dig deeper before you apply",
    };
  return {
    tone: "text-red-700",
    bg: "bg-red-50 border-red-300",
    icon: ShieldAlert,
    label: "Likely a ghost job or a scam — walk away",
  };
}

/* ---------------------------------------------------------------- view  */

export function GhostDetector({ initialText = "" }: { initialText?: string }) {
  const [mode, setMode] = React.useState<"presets" | "custom">("custom");
  const [postingId, setPostingId] = React.useState("sketchy");
  const [customText, setCustomText] = React.useState(initialText);
  const [scanning, setScanning] = React.useState(false);
  const [checkIdx, setCheckIdx] = React.useState(0);
  const [result, setResult] = React.useState<{
    truth: Record<string, Status>;
    title: string;
  } | null>(null);

  const posting = POSTINGS.find((p) => p.id === postingId)!;

  const runScan = () => {
    if (scanning) return;
    setResult(null);
    setScanning(true);
    setCheckIdx(0);
    let i = 0;
    const t = setInterval(() => {
      i += 1;
      setCheckIdx(i);
      if (i >= CHECKS.length) {
        clearInterval(t);
        const truth: Record<string, Status> =
          mode === "custom" && customText.trim().length > 20
            ? scanCustom(customText)
            : mode === "custom"
              ? {
                  fee: "unknown",
                  salary: "unknown",
                  fresh: "unknown",
                  domain: "unknown",
                  skills: "unknown",
                  hype: "unknown",
                  contact: "unknown",
                  title: "unknown",
                }
              : posting.truth;
        setTimeout(() => {
          setResult({
            truth,
            title:
              mode === "custom" && customText.trim().length > 20
                ? "Your posting"
                : mode === "custom"
                  ? "Too little text to scan — paste the full description"
                  : `${posting.title} · ${posting.company}`,
          });
          setScanning(false);
        }, 260);
      }
    }, 150);
  };

  const score = result ? scoreOf(result.truth) : null;
  const verdict = result && score !== null ? verdictOf(score) : null;

  return (
    <section
      id="ghost"
      className="scroll-mt-24 border-y border-border bg-muted/50 py-20 lg:py-28"
    >
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <Reveal>
            <Eyebrow>Tool 1 · Ghost Job Detector</Eyebrow>
            <h2 className="mt-4 text-3xl font-semibold leading-[1.12] tracking-tight text-foreground sm:text-4xl">
              Some “jobs” are fake or already dead.{" "}
              <span className="serif-accent">Know before you apply.</span>
            </h2>
            <p className="mt-4 max-w-lg text-[17px] leading-relaxed text-muted-foreground">
              Paste the description to check for fee requests, vague duties and missing pay details. Confirm the opening on the employer's careers page.
            </p>
            <ul className="mt-6 space-y-2.5 text-sm text-muted-foreground">
              <li className="flex gap-2.5">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-teal" />
                Weighted signals, not vibes — a fee request alone tanks the
                score.
              </li>
              <li className="flex gap-2.5">
                <ShieldAlert className="mt-0.5 size-4 shrink-0 text-teal" />
                Runs in your browser in seconds, on any site, before you fill out the application.
              </li>
              <li className="flex gap-2.5">
                <ScanSearch className="mt-0.5 size-4 shrink-0 text-teal" />
                Try a preset on the right, or paste your own posting.
              </li>
            </ul>
          </Reveal>

          <Reveal delay={0.12}>
            <div className="rounded-lg border border-border bg-white p-5 shadow-[0_4px_24px_rgba(14,21,23,0.06)] sm:p-6">
              <div className="flex flex-wrap gap-1.5 rounded-lg border border-border bg-muted p-1">
                <button
                  onClick={() => {
                    setMode("presets");
                    setResult(null);
                  }}
                  className={
                    "flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors " +
                    (mode === "presets"
                      ? "bg-ink text-white"
                      : "text-muted-foreground hover:text-foreground")
                  }
                >
                  Sample postings
                </button>
                <button
                  onClick={() => {
                    setMode("custom");
                    setResult(null);
                  }}
                  className={
                    "flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors " +
                    (mode === "custom"
                      ? "bg-ink text-white"
                      : "text-muted-foreground hover:text-foreground")
                  }
                >
                  Paste your own
                </button>
              </div>

              {mode === "presets" ? (
                <>
                  <div className="mt-4 grid grid-cols-3 gap-2">
                    {POSTINGS.map((p) => (
                      <button
                        key={p.id}
                        onClick={() => {
                          setPostingId(p.id);
                          setResult(null);
                        }}
                        className={
                          "rounded-lg border px-3 py-2.5 text-left transition-all " +
                          (p.id === postingId
                            ? "border-teal/55 bg-accent/50"
                            : "border-border bg-white hover:border-teal/35")
                        }
                      >
                        <span className="block text-xs font-semibold leading-tight">
                          {p.company}
                        </span>
                        <span className="mt-0.5 block text-[10px] leading-tight text-muted-foreground">
                          {p.id === "good"
                            ? "the healthy one"
                            : p.id === "mixed"
                              ? "the so-so one"
                              : "the sketchy one"}
                        </span>
                      </button>
                    ))}
                  </div>

                  <div className="mt-4 rounded-lg border border-border bg-muted/50 p-4">
                    <p className="text-sm font-semibold">{posting.title}</p>
                    <p className="font-mono text-[11px] text-muted-foreground">
                      {posting.meta}
                    </p>
                    <ul className="mt-2.5 space-y-1">
                      {posting.lines.map((l) => (
                        <li
                          key={l}
                          className="text-xs leading-relaxed text-foreground/75"
                        >
                          · {l}
                        </li>
                      ))}
                    </ul>
                  </div>
                </>
              ) : (
                <textarea
                  value={customText}
                  maxLength={30000} onChange={(e) => {setCustomText(e.target.value);setResult(null);}}
                  placeholder="Paste a job description you’re suspicious about…"
                  className="thin-scroll mt-4 min-h-[150px] w-full resize-none rounded-lg border border-border bg-white p-4 text-xs leading-relaxed outline-none placeholder:text-muted-foreground/70 focus:ring-2 focus:ring-teal/35"
                  aria-label="Job description to scan"
                />
              )}

              <Button
                onClick={runScan}
                disabled={scanning || (mode === "custom" && customText.trim().length <= 20)}
                className="mt-4 w-full gap-2 rounded-lg bg-ink text-white hover:bg-ink/85"
              >
                {scanning ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Scanning…
                  </>
                ) : (
                  <>
                    <ScanSearch className="size-4" />
                    Scan this posting
                  </>
                )}
              </Button>

              {/* scanning / result area */}
              <div className="mt-4 min-h-[188px] rounded-lg border border-border bg-muted/50 p-4">
                {scanning ? (
                  <div className="space-y-1.5">
                    {CHECKS.slice(0, Math.min(checkIdx + 1, CHECKS.length)).map(
                      (c, i) => (
                        <motion.div
                          key={c.key}
                          initial={{ opacity: 0, x: -8 }}
                          animate={{ opacity: 1, x: 0 }}
                          className="flex items-center gap-2 text-[11px] text-muted-foreground"
                        >
                          {i < checkIdx ? (
                            <CheckCircle2 className="size-3 text-teal" />
                          ) : (
                            <Loader2 className="size-3 animate-spin text-teal" />
                          )}
                          {c.label}
                        </motion.div>
                      )
                    )}
                  </div>
                ) : result && verdict && score !== null ? (
                  <AnimatePresence>
                    <motion.div
                      key="result"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-xs font-semibold">{result.title}</p>
                        <span className="font-mono text-xl font-medium">
                          {score}
                          <span className="text-xs text-muted-foreground">
                            /100
                          </span>
                        </span>
                      </div>
                      <div
                        className={
                          "mt-2.5 flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold " +
                          verdict.bg +
                          " " +
                          verdict.tone
                        }
                      >
                        <verdict.icon className="size-4 shrink-0" />
                        {verdict.label}
                      </div>
                      <div className="mt-3 space-y-1">
                        {CHECKS.map((c) => {
                          const s = result.truth[c.key];
                          const Icon =
                            s === "pass"
                              ? CheckCircle2
                              : s === "fail"
                                ? CircleAlert
                                : CircleHelp;
                          const cls =
                            s === "pass"
                              ? "text-teal"
                              : s === "fail"
                                ? "text-red-500"
                                : "text-muted-foreground/60";
                          return (
                            <div
                              key={c.key}
                              className="flex items-center gap-2 text-[11px]"
                            >
                              <Icon className={"size-3 shrink-0 " + cls} />
                              <span
                                className={
                                  s === "unknown"
                                    ? "text-muted-foreground/70"
                                    : "text-foreground/80"
                                }
                              >
                                {c.label}
                              </span>
                              {s === "unknown" && (
                                <span className="ml-auto font-mono text-[10px] italic text-muted-foreground/70">
                                  can’t tell from text
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </motion.div>
                  </AnimatePresence>
                ) : (
                  <div className="grid h-full min-h-[150px] place-items-center text-center text-xs text-muted-foreground">
                    Press “Scan this posting” and the detector will weigh every
                    red flag, one by one.
                  </div>
                )}
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
