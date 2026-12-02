"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, CircleAlert, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Eyebrow, MonoLabel, Reveal } from "./section-heading";
import { ScoreRing } from "./score-ring";

/* ------------------------------------------------------------ analyzer */

type Issue = {
  id: number;
  kind: "weak" | "verb" | "number" | "sections";
  line?: string;
  lineIndex?: number;
  message: string;
  fix?: string;
  fixedLine?: string;
};

const WEAK_STARTS: [RegExp, string][] = [
  [/^responsible for handling/i, "Resolved"],
  [/^responsible for/i, "Owned"],
  [/^worked on/i, "Built"],
  [/^helped (with|to)?/i, "Drove"],
  [/^assisted (with|in)?/i, "Ran"],
  [/^involved in/i, "Led"],
  [/^participated in/i, "Led"],
  [/^duties included/i, "Owned"],
  [/^tasked with/i, "Owned"],
  [/^made/i, "Built"],
  [/^did/i, "Delivered"],
];

const STRONG_VERB =
  /^(built|led|launched|resolved|drove|cut|grew|shipped|designed|automated|reduced|increased|negotiated|owned|ran|created|improved|delivered|founded|trained|analyzed|migrated|scaled|saved)/i;

function analyze(text: string): { score: number; issues: Issue[] } {
  const issues: Issue[] = [];
  let id = 0;
  const lines = text
    .split("\n")
    .map((l) => l.trim().replace(/^[-•*]\s*/, ""))
    .filter((l) => l.length > 0);

  lines.forEach((line, idx) => {
    // skip section headings like "Experience"
    if (/^(experience|education|skills|projects|certifications)$/i.test(line))
      return;
    const hasNumber = /\d/.test(line);
    const weakMatch = WEAK_STARTS.find(([re]) => re.test(line));

    if (weakMatch) {
      const verb = weakMatch[1];
      const rest = line.replace(weakMatch[0], "");
      issues.push({
        id: id++,
        kind: "weak",
        line,
        lineIndex: idx,
        message: `“${line.slice(0, 42)}${line.length > 42 ? "…" : ""}” opens with a passive phrase recruiters skim past.`,
        fix: "Lead with the result",
        fixedLine: `${verb}${rest}`,
      });
    } else if (!STRONG_VERB.test(line)) {
      issues.push({
        id: id++,
        kind: "verb",
        line,
        lineIndex: idx,
        message: `“${line.slice(0, 42)}${line.length > 42 ? "…" : ""}” starts with a weak verb.`,
        fix: "A stronger verb",
        fixedLine: `Built ${line.charAt(0).toLowerCase()}${line.slice(1)}`,
      });
    }

    if (!hasNumber) {
      issues.push({
        id: id++,
        kind: "number",
        line,
        lineIndex: idx,
        message: `“${line.slice(0, 40)}${line.length > 40 ? "…" : ""}” has no number in it. Quantified bullets get ~2× the recruiter reads.`,
        fix: "Insert example metric",
        fixedLine: `${line} (cut prep time by 30% — example, edit me)`,
      });
    }
  });

  if (!/(experience|education|skills)/i.test(text)) {
    issues.push({
      id: id++,
      kind: "sections",
      message:
        "No standard headings (Experience, Education, Skills) found — ATS parsers need real section names.",
      fix: "Note to self",
    });
  }

  const score = Math.max(21, Math.min(98, 100 - issues.length * 13));
  return { score, issues };
}

function gradeOf(score: number) {
  if (score >= 90) return "A";
  if (score >= 80) return "B";
  if (score >= 65) return "C";
  if (score >= 50) return "D";
  return "F";
}

const DEFAULT_TEXT = `Experience
Responsible for handling 40 customer complaints a week
Worked on the monthly sales report for the regional team
Helped with onboarding of 3 new analysts
Improved the refund process
Education
Skills`;

/* --------------------------------------------------------------- view  */

export function AtsChecker() {
  const [text, setText] = React.useState(DEFAULT_TEXT);
  const [result, setResult] = React.useState<ReturnType<typeof analyze> | null>(
    null
  );
  const [applied, setApplied] = React.useState<Set<number>>(new Set());

  const score = React.useMemo(() => analyze(text).score, [text]);

  const run = () => {
    const r = analyze(text);
    setResult(r);
    setApplied(new Set());
  };

  const applyFix = (issue: Issue) => {
    if (!issue.fixedLine || issue.lineIndex === undefined) return;
    const lines = text.split("\n");
    let nonEmpty = -1;
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].trim()) nonEmpty++;
      if (nonEmpty === issue.lineIndex) {
        lines[i] = "- " + issue.fixedLine;
        break;
      }
    }
    setText(lines.join("\n"));
    setApplied((prev) => new Set(prev).add(issue.id));
    setResult(analyze(lines.join("\n")));
  };

  const fixedCount = applied.size;
  const projected = result ? analyze(text).score : score;

  return (
    <section id="ats" className="scroll-mt-24 py-20 lg:py-28">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto flex max-w-3xl flex-col items-center gap-4 text-center">
          <Eyebrow>Try it now — free, no sign-up</Eyebrow>
          <h2 className="text-3xl font-semibold leading-[1.12] tracking-tight text-foreground sm:text-4xl lg:text-[2.8rem]">
            Check your ATS score.{" "}
            <span className="serif-accent">Then raise it in a click.</span>
          </h2>
          <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            This is the real scorer, right here on the page. Paste a few of
            your bullet points and see exactly what a recruiter and an ATS see
            — then apply the fixes one by one and watch the ring climb.
          </p>
        </Reveal>

        <div className="mt-12 grid gap-5 lg:grid-cols-[1.2fr_1fr]">
          {/* editor */}
          <Reveal>
            <div className="flex h-full flex-col rounded-lg border border-border bg-white p-5 sm:p-6">
              <div className="mb-3 flex items-center justify-between">
                <MonoLabel className="uppercase tracking-[0.12em]">
                  Paste your resume bullets
                </MonoLabel>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 rounded-md text-xs text-muted-foreground hover:text-foreground"
                  onClick={() => {
                    setText(DEFAULT_TEXT);
                    setResult(null);
                    setApplied(new Set());
                  }}
                >
                  Reset demo text
                </Button>
              </div>
              <Textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                className="thin-scroll min-h-[220px] flex-1 resize-none rounded-lg border-border bg-white font-mono text-[13px] leading-relaxed focus-visible:ring-teal/40"
                aria-label="Resume bullet points"
              />
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <Button
                  onClick={run}
                  className="gap-2 rounded-lg bg-ink text-white hover:bg-ink/85"
                >
                  Score my resume
                  <ArrowRight className="size-4" />
                </Button>
                <p className="font-mono text-[11px] text-muted-foreground">
                  Deleted from your browser the moment you leave. Nothing is
                  uploaded.
                </p>
              </div>
            </div>
          </Reveal>

          {/* results */}
          <Reveal delay={0.1}>
            <div className="flex h-full flex-col rounded-lg border border-border bg-white p-5 sm:p-6">
              <div className="flex items-center gap-5">
                <ScoreRing value={score} size={110} label={`Grade ${gradeOf(score)}`} />
                <div className="flex-1">
                  <p className="text-sm font-semibold leading-snug">
                    {score >= 80
                      ? "Strong. Recruiters will see results, not duties."
                      : score >= 60
                        ? "Decent bones. A few fixes from a top grade."
                        : "The ATS is likely skipping your best work. Fix the red items."}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                    Scored the way an ATS reads: verbs, metrics, structure,
                    parseable lines. Updates live as you edit or apply fixes.
                  </p>
                  {result ? (
                    <p className="mt-2 font-mono text-[11px] font-medium text-teal">
                      {fixedCount > 0
                        ? `${fixedCount} fix${fixedCount > 1 ? "es" : ""} applied — projected score ${projected} (Grade ${gradeOf(projected)})`
                        : "Apply the one-click fixes to see the projection"}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="thin-scroll mt-5 max-h-[240px] flex-1 space-y-2.5 overflow-y-auto pr-1">
                <AnimatePresence initial={false}>
                  {result?.issues.length === 0 && (
                    <motion.p
                      key="clean"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="rounded-lg border border-teal/30 bg-accent p-4 text-sm font-medium text-accent-foreground"
                    >
                      Nothing to flag — every bullet leads with a result and a
                      number. This is what “Grade A” reads like.
                    </motion.p>
                  )}
                  {result?.issues.map((issue) => {
                    const done = applied.has(issue.id);
                    return (
                      <motion.div
                        key={issue.id}
                        layout
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0.4 }}
                        className={
                          "rounded-lg border p-3.5 " +
                          (done
                            ? "border-teal/35 bg-accent/60"
                            : "border-border bg-white")
                        }
                      >
                        <div className="flex items-start gap-2.5">
                          <CircleAlert
                            className={
                              "mt-0.5 size-4 shrink-0 " +
                              (done ? "text-teal" : "text-amber-600")
                            }
                          />
                          <div className="flex-1 space-y-2">
                            <p className="text-xs leading-relaxed text-foreground/85">
                              {issue.message}
                            </p>
                            {issue.fix && !done ? (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 gap-1.5 rounded-md border-border px-3 text-[11px] font-medium shadow-none hover:bg-accent hover:text-accent-foreground"
                                onClick={() => applyFix(issue)}
                              >
                                <Sparkles className="size-3 text-teal" />
                                One-click fix · {issue.fix}
                              </Button>
                            ) : null}
                            {done ? (
                              <p className="font-mono text-[11px] font-medium text-teal">
                                Raised ✓ — score now {projected}
                              </p>
                            ) : null}
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
                {!result && (
                  <div className="rounded-lg border border-dashed border-border p-4 text-xs leading-relaxed text-muted-foreground">
                    Press “Score my resume” and the issue list will appear here
                    — weak phrases, missing metrics, structure gaps — each with
                    a one-click fix.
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
