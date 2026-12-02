"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  CheckCircle2,
  ClipboardList,
  FileUp,
  FlaskConical,
  Flame,
  Gauge,
  IndianRupee,
  Loader2,
  MapPin,
  MousePointerClick,
  ScanSearch,
  Send,
  ShieldAlert,
  Target,
  Wand2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Eyebrow, MonoLabel } from "./section-heading";
import { ScoreRing } from "./score-ring";

/* ------------------------------------------------------------------ data */

type Company = {
  brand: string;
  short: string;
  role: string;
  loc: string;
  pay: string;
  atsBefore: number;
  atsAfter: number;
  fillSec: string;
  reqs: string[];
  bullets: { before: string; after: string; kw: string }[];
  fields: [string, string][];
};

const COMPANIES: Company[] = [
  {
    brand: "Marigold Logistics",
    short: "ML",
    role: "Operations Manager",
    loc: "Gurugram · On-site",
    pay: "₹18–24 LPA",
    atsBefore: 58,
    atsAfter: 91,
    fillSec: "3.7",
    reqs: ["Vendor management", "SLA tracking", "Excel"],
    bullets: [
      {
        before: "Handled vendors for 14 dark stores",
        after: "Ran vendor ops and SLAs across 14 dark stores",
        kw: "SLAs",
      },
      {
        before: "Made weekly Excel reports for leaders",
        after: "Built weekly Excel reports for leadership",
        kw: "leadership",
      },
    ],
    fields: [
      ["Full name", "Aditi Rao"],
      ["Email", "aditi.rao@example.com"],
      ["Phone", "+91 98450 12345"],
      ["Notice period", "30 days"],
    ],
  },
  {
    brand: "Kaveri Pay",
    short: "KP",
    role: "Product Analyst",
    loc: "Pune · On-site",
    pay: "₹10–14 LPA",
    atsBefore: 61,
    atsAfter: 92,
    fillSec: "3.4",
    reqs: ["SQL", "Funnels", "Churn analysis"],
    bullets: [
      {
        before: "Built weekly sales reports for our regional team",
        after: "Built weekly sales reports in SQL and Power BI",
        kw: "SQL",
      },
      {
        before: "Studied why buyers stopped coming back",
        after: "Cut churn 9% with cohort and churn analysis",
        kw: "churn analysis",
      },
    ],
    fields: [
      ["Full name", "Aditi Rao"],
      ["Email", "aditi.rao@example.com"],
      ["Years of SQL", "2 years"],
      ["Resume", "Aditi_Rao_Kaveri.docx"],
    ],
  },
  {
    brand: "Neelgiri Health",
    short: "NH",
    role: "Analytics Associate",
    loc: "Bengaluru · Hybrid",
    pay: "₹9–12 LPA",
    atsBefore: 55,
    atsAfter: 88,
    fillSec: "4.1",
    reqs: ["Power BI", "Cohort analysis", "Dashboards"],
    bullets: [
      {
        before: "Made dashboards that the ops team used daily",
        after: "Built daily Power BI dashboards for 40 ops staff",
        kw: "Power BI",
      },
      {
        before: "Looked at repeat purchase data",
        after: "Found repeat-purchase drivers with cohort analysis",
        kw: "cohort analysis",
      },
    ],
    fields: [
      ["Full name", "Aditi Rao"],
      ["Email", "aditi.rao@example.com"],
      ["Current city", "Pune, Maharashtra"],
      ["Resume", "Aditi_Rao_Neelgiri.docx"],
    ],
  },
];

const PHASES = [
  "Reading the job",
  "Matching skills",
  "Tailoring resume",
  "Filling application",
  "Ready to send",
];

const PHASE_SECONDS = ["0.8", "1.6", "3.1", "3.7", "3.7"];

const EXTRA_TOOLS = [
  { href: "#ghost", icon: ShieldAlert, label: "Ghost Job Detector" },
  { href: "#interview", icon: ScanSearch, label: "Interview Copilot" },
  { href: "#salary", icon: IndianRupee, label: "Salary Radar" },
  { href: "#ablab", icon: FlaskConical, label: "A/B Resume Lab" },
  { href: "#streaks", icon: Flame, label: "Daily Streaks" },
];

/* ------------------------------------------------------------------- ui  */

export function Hero() {
  const [step, setStep] = React.useState(0);
  const [filled, setFilled] = React.useState(0);

  const phase = step % 5;
  const companyIdx = Math.floor(step / 5) % COMPANIES.length;
  const company = COMPANIES[companyIdx];

  React.useEffect(() => {
    const t = setInterval(() => setStep((s) => s + 1), 1600);
    return () => clearInterval(t);
  }, []);

  React.useEffect(() => {
    if (phase !== 3) {
      setFilled(0);
      return;
    }
    setFilled(0);
    const t = setInterval(() => {
      setFilled((f) => Math.min(company.fields.length, f + 1));
    }, 330);
    return () => clearInterval(t);
  }, [phase, companyIdx, company.fields.length]);

  return (
    <section id="top" className="relative overflow-hidden border-b border-border">
      {/* faint watermark mark, Concilio-style */}
      <div
        aria-hidden
        className="watermark-fade pointer-events-none absolute -right-24 top-8 hidden h-[560px] w-[560px] lg:block"
      >
        <Send className="h-full w-full rotate-[8deg] text-ink/[0.05]" strokeWidth={1.1} />
      </div>

      <div className="relative mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8">
        {/* breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 pt-8 text-[13px] text-muted-foreground">
          <span>Home</span>
          <span className="text-border" aria-hidden>/</span>
          <span className="text-foreground">Apply</span>
        </nav>

        <div className="grid items-center gap-12 pb-16 pt-8 lg:grid-cols-[1.02fr_0.98fr] lg:gap-14 lg:pb-24 lg:pt-10">
          {/* ------------------------------------------------ left copy */}
          <div className="flex flex-col items-start gap-6">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <Eyebrow>The auto-apply copilot that learns you</Eyebrow>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.08 }}
              className="text-[2.6rem] font-semibold leading-[1.06] tracking-tight text-foreground sm:text-6xl lg:text-[4.1rem]"
            >
              Find your best fit. Tailor your resume.{" "}
              <span className="serif-accent">
                Fill any application, in seconds.
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.16 }}
              className="max-w-xl text-[17px] leading-relaxed text-muted-foreground"
            >
              Open any job on any site — even one it has never seen — and
              ApplyPilot reads it, tailors your resume in your own design, and
              fills the whole application page after page, ready to send. Every
              form it fills teaches it you, so the next one is faster.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.24 }}
              className="flex flex-wrap items-center gap-3"
            >
              <Button
                size="lg"
                className="h-11 gap-2 rounded-lg bg-ink px-5 text-[15px] font-medium text-white hover:bg-ink/85"
                asChild
              >
                <a href="#apply">
                  Start applying free
                  <ArrowRight className="size-4" />
                </a>
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="h-11 gap-2 rounded-lg border-border bg-white px-5 text-[15px] font-medium shadow-none hover:bg-muted"
                asChild
              >
                <a href="#ats">
                  <Gauge className="size-4 text-teal" />
                  Check my ATS score
                </a>
              </Button>
            </motion.div>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="font-mono text-[11.5px] text-muted-foreground"
            >
              Free to start · No card needed · Deleted on request, always
            </motion.p>

            {/* unique extras chips */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.38 }}
              className="flex flex-col gap-2.5 pt-1"
            >
              <MonoLabel className="uppercase tracking-[0.12em]">
                Only on ApplyPilot — five tools no other copilot has
              </MonoLabel>
              <div className="flex flex-wrap gap-2">
                {EXTRA_TOOLS.map((t) => (
                  <a
                    key={t.href}
                    href={t.href}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-white px-3 py-1.5 text-xs font-medium text-foreground/80 transition-all hover:-translate-y-0.5 hover:border-teal/50 hover:text-teal"
                  >
                    <t.icon className="size-3.5 text-teal" />
                    {t.label}
                  </a>
                ))}
              </div>
            </motion.div>
          </div>

          {/* ------------------------------------------------ right demo */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="relative"
          >
            {/* floating chips */}
            <div className="absolute -left-3 -top-4 z-20 hidden items-center gap-1.5 rounded-lg border border-border bg-white px-3 py-1.5 text-xs font-medium shadow-[0_2px_10px_rgba(14,21,23,0.08)] md:inline-flex">
              <BadgeCheck className="size-3.5 text-teal" />
              ATS {company.atsAfter}/100 after tailoring
            </div>
            <div className="absolute -bottom-4 -right-2 z-20 hidden items-center gap-1.5 rounded-lg border border-border bg-white px-3 py-1.5 text-xs font-medium shadow-[0_2px_10px_rgba(14,21,23,0.08)] md:inline-flex">
              <MousePointerClick className="size-3.5 text-amber-600" />
              Whole form in {company.fillSec} s
            </div>

            <div className="relative rounded-xl border border-border bg-white p-4 shadow-[0_4px_24px_rgba(14,21,23,0.07)] sm:p-5">
              {/* header */}
              <div className="flex items-center justify-between gap-3 border-b border-border pb-3.5">
                <div className="flex items-center gap-3">
                  <span className="grid size-9 place-items-center rounded-lg bg-muted font-mono text-[13px] font-medium text-foreground">
                    {company.short}
                  </span>
                  <div className="leading-tight">
                    <div className="flex items-center gap-1.5 text-sm font-semibold">
                      <Building2 className="size-3.5 text-muted-foreground" />
                      {company.brand}
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                      {company.role}
                      <span className="inline-flex items-center gap-0.5">
                        <MapPin className="size-3" />
                        {company.loc}
                      </span>
                    </div>
                  </div>
                </div>
                <span className="rounded-lg bg-muted px-2.5 py-1 font-mono text-[11px] font-medium text-muted-foreground">
                  {PHASE_SECONDS[phase]} s
                </span>
              </div>

              <div className="grid gap-4 pt-4 sm:grid-cols-[176px_1fr]">
                {/* steps rail */}
                <ol className="flex flex-row gap-1.5 overflow-x-auto thin-scroll sm:flex-col sm:gap-0">
                  {PHASES.map((p, i) => {
                    const done = i < phase;
                    const active = i === phase;
                    return (
                      <li
                        key={p}
                        className={
                          "relative flex items-center gap-2 px-2 py-1.5 text-[11px] font-medium leading-tight sm:text-xs " +
                          (active
                            ? "text-teal"
                            : done
                              ? "text-muted-foreground"
                              : "text-muted-foreground/55")
                        }
                      >
                        {done ? (
                          <CheckCircle2 className="size-3.5 shrink-0 text-teal" />
                        ) : active ? (
                          <Loader2 className="size-3.5 shrink-0 animate-spin text-teal" />
                        ) : (
                          <span className="grid size-3.5 shrink-0 place-items-center rounded-full border border-current opacity-50" />
                        )}
                        <span className="whitespace-nowrap">{p}</span>
                        {i < PHASES.length - 1 ? (
                          <span
                            aria-hidden
                            className="absolute -bottom-0.5 left-[13px] top-[calc(100%+2px)] hidden w-px sm:block"
                          />
                        ) : null}
                      </li>
                    );
                  })}
                </ol>

                {/* phase pane */}
                <div className="relative min-h-[248px] overflow-hidden rounded-lg border border-border bg-muted/40 p-4 sm:min-h-[260px]">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={`${companyIdx}-${phase}`}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.28 }}
                      className="flex h-full flex-col gap-3"
                    >
                      {phase === 0 ? (
                        <PhaseRead company={company} />
                      ) : phase === 1 ? (
                        <PhaseMatch company={company} />
                      ) : phase === 2 ? (
                        <PhaseTailor company={company} />
                      ) : phase === 3 ? (
                        <PhaseFill company={company} filled={filled} />
                      ) : (
                        <PhaseSent company={company} />
                      )}
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>

              {/* progress footer */}
              <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <Wand2 className="size-3.5 text-teal" />
                  {phase < 3
                    ? "Working on it — you watch, you approve"
                    : phase === 3
                      ? `${filled} of ${company.fields.length} fields filled`
                      : "Ready on the page — you hit Send"}
                </div>
                <div className="flex gap-1">
                  {COMPANIES.map((c, i) => (
                    <span
                      key={c.short}
                      className={
                        "h-1.5 rounded-full transition-all " +
                        (i === companyIdx
                          ? "w-5 bg-teal"
                          : "w-1.5 bg-muted-foreground/25")
                      }
                    />
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* trust strip */}
      <div className="relative border-t border-border bg-muted/40">
        <div className="mx-auto flex max-w-[1200px] flex-col items-center gap-3 px-4 py-5 sm:px-6 lg:flex-row lg:justify-between lg:px-8">
          <MonoLabel className="uppercase tracking-[0.14em]">
            Works everywhere you apply
          </MonoLabel>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm font-semibold text-muted-foreground/85">
            {[
              "LinkedIn",
              "Naukri",
              "Indeed",
              "Internshala",
              "Greenhouse",
              "Workday",
              "Lever",
              "Ashby",
              "Keka",
              "Any careers page",
            ].map((s) => (
              <span key={s}>{s}</span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* --------------------------------------------------------- phase panes */

function PhaseRead({ company }: { company: Company }) {
  return (
    <>
      <MonoLabel>The job, as ApplyPilot reads it</MonoLabel>
      <div className="rounded-lg border border-border bg-white p-3.5">
        <div className="flex items-center justify-between text-sm font-semibold">
          {company.role}
          <span className="rounded-md bg-accent px-2 py-0.5 font-mono text-[11px] font-medium text-accent-foreground">
            {company.pay}
          </span>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">{company.brand}</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {company.reqs.map((r, i) => (
            <motion.span
              key={r}
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1 + i * 0.14, duration: 0.25 }}
              className="rounded-md border border-border bg-white px-2 py-0.5 text-[11px] font-medium text-foreground/80"
            >
              {r}
            </motion.span>
          ))}
        </div>
      </div>
      <p className="text-[11px] leading-relaxed text-muted-foreground">
        Requirements, skills and keywords pulled out — even on a careers page
        ApplyPilot has never seen.
      </p>
    </>
  );
}

function PhaseMatch({ company }: { company: Company }) {
  return (
    <>
      <MonoLabel>Your skills vs the job</MonoLabel>
      <div className="flex flex-col gap-2">
        {company.reqs.map((r, i) => (
          <motion.div
            key={r}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.08 + i * 0.16, duration: 0.3 }}
            className="flex items-center justify-between rounded-lg border border-border bg-white px-3 py-2"
          >
            <span className="text-xs font-medium">{r}</span>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal">
              <CheckCircle2 className="size-3.5" />
              In your resume
            </span>
          </motion.div>
        ))}
      </div>
      <p className="text-[11px] leading-relaxed text-muted-foreground">
        Nothing invented — matched from your real experience, and the gaps
        shown honestly.
      </p>
    </>
  );
}

function PhaseTailor({ company }: { company: Company }) {
  const b = company.bullets[0];
  return (
    <>
      <div className="flex items-center justify-between">
        <MonoLabel>Tailored for {company.brand}</MonoLabel>
        <ScoreRing value={company.atsAfter} size={52} stroke={5} />
      </div>
      <div className="rounded-lg border border-border bg-white p-3">
        <p className="text-[11px] text-muted-foreground line-through decoration-red-400/70">
          {b.before}
        </p>
        <p className="mt-1.5 text-xs font-medium leading-relaxed">
          {b.after.split(b.kw)[0]}
          <mark className="rounded-sm bg-accent px-1 font-semibold text-accent-foreground">
            {b.kw}
          </mark>
          {b.after.split(b.kw)[1]}
        </p>
      </div>
      <div className="mt-auto flex items-center justify-between text-[11px] text-muted-foreground">
        <span>Your design, photo and fonts kept · only the words change</span>
        <span className="font-semibold text-teal">
          {company.atsBefore} → {company.atsAfter}
        </span>
      </div>
    </>
  );
}

function PhaseFill({
  company,
  filled,
}: {
  company: Company;
  filled: number;
}) {
  return (
    <>
      <MonoLabel>Application on {company.brand}</MonoLabel>
      <div className="flex flex-col gap-1.5">
        {company.fields.map(([label, value], i) => {
          const shown = i < filled;
          return (
            <div
              key={label}
              className={
                "flex items-center justify-between rounded-md border px-3 py-1.5 transition-colors " +
                (shown
                  ? "border-teal/40 bg-accent/60"
                  : "border-dashed border-border bg-white opacity-60")
              }
            >
              <span className="font-mono text-[10.5px] text-muted-foreground">
                {label}
              </span>
              <span className="flex items-center gap-1.5 text-[11px] font-semibold">
                {shown ? (
                  <>
                    {value}
                    <CheckCircle2 className="size-3 text-teal" />
                  </>
                ) : (
                  <span className="inline-block h-2.5 w-16 rounded-full bg-muted-foreground/15" />
                )}
              </span>
            </div>
          );
        })}
      </div>
      <p className="mt-auto text-[11px] leading-relaxed text-muted-foreground">
        Next presses, uploads, weird custom questions — it keeps going page
        after page.
      </p>
    </>
  );
}

function PhaseSent({ company }: { company: Company }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2.5 py-4 text-center">
      <motion.div
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 18 }}
        className="grid size-14 place-items-center rounded-full bg-accent"
      >
        <CheckCircle2 className="size-8 text-teal" />
      </motion.div>
      <div className="text-sm font-semibold">Ready to send to {company.brand}</div>
      <p className="max-w-[240px] text-[11px] leading-relaxed text-muted-foreground">
        The tailored resume is attached, every answer saved for next time. One
        click from you, and it is gone.
      </p>
      <span className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-amber-100 px-3 py-1 font-mono text-[11px] font-medium text-amber-800">
        <Flame className="size-3.5" />
        Streak +1 · 14 applications this week
      </span>
    </div>
  );
}
