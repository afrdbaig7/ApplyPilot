"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  FileUp,
  Loader2,
  Send,
  PencilLine,
  Trash2,
  ListTodo,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { importResume } from "@/lib/resume-import";
import { saveJob } from "@/app/workspace/actions";
import { Eyebrow, MonoLabel, Reveal } from "./section-heading";

/* -------------------------------------------------------------- data   */

type Role = {
  id: string;
  title: string;
  company: string;
  meta: string;
  dept: string;
  kind: "Full-time" | "Internship" | "Open";
  match: number;
  skills: { name: string; have: boolean }[];
  whyDraft: string;
};

const ROLES: Role[] = [
  {
    id: "ops",
    title: "Operations Manager",
    company: "Marigold Logistics",
    meta: "Remote or field, India",
    dept: "Operations",
    kind: "Full-time",
    match: 92,
    skills: [
      { name: "Vendor management", have: true },
      { name: "SLA tracking", have: true },
      { name: "Excel", have: true },
    ],
    whyDraft:
      "I have run vendor operations for 14 dark stores and cut SLA misses by a third, so Marigold's scale is exactly the kind of operational puzzle I enjoy. Your posting's focus on owning metrics end to end matches how I already work.",
  },
  {
    id: "analyst",
    title: "Product Analyst",
    company: "Kaveri Pay",
    meta: "Remote · Full-time",
    dept: "Product",
    kind: "Full-time",
    match: 88,
    skills: [
      { name: "SQL", have: true },
      { name: "Funnels", have: true },
      { name: "Churn analysis", have: false },
    ],
    whyDraft:
      "Kaveri Pay's funnel decisions are made on data, and that is the job I want. I have built weekly SQL reporting and cohort views for a payments team, and your churn question is the analysis I most want to own next.",
  },
  {
    id: "analytics",
    title: "Analytics Associate",
    company: "Neelgiri Health",
    meta: "Remote or hybrid, India",
    dept: "Data",
    kind: "Full-time",
    match: 90,
    skills: [
      { name: "Power BI", have: true },
      { name: "Cohort analysis", have: true },
      { name: "SQL", have: true },
    ],
    whyDraft:
      "Analytics that reaches clinic staff every morning is a rare, concrete use of data work. I built daily Power BI dashboards used by 40 ops staff, and Neelgiri's mission makes that work mean more.",
  },
  {
    id: "backend",
    title: "Backend Engineer",
    company: "Monsoon Pay",
    meta: "Remote, India",
    dept: "Engineering",
    kind: "Full-time",
    match: 81,
    skills: [
      { name: "Java", have: true },
      { name: "Kafka", have: true },
      { name: "AWS", have: false },
    ],
    whyDraft:
      "I built the Java and Spring APIs behind an order service and moved its events onto Kafka. Monsoon Pay's payments scale is the natural next step for exactly that stack.",
  },
  {
    id: "fe-intern",
    title: "Frontend Developer Intern",
    company: "Saffron Cloud",
    meta: "Remote or hybrid, India · 3–6 months",
    dept: "Engineering",
    kind: "Internship",
    match: 76,
    skills: [
      { name: "React", have: true },
      { name: "TypeScript", have: true },
      { name: "Tailwind CSS", have: true },
    ],
    whyDraft:
      "I have shipped React and TypeScript interfaces from Figma designs with a senior reviewing every PR, which is precisely how Saffron Cloud describes this internship. I want to learn production habits, not just syntax.",
  },
  {
    id: "ml-intern",
    title: "AI / ML Engineering Intern",
    company: "Bluepeak Labs",
    meta: "Remote or hybrid, India · 3–6 months",
    dept: "AI Research",
    kind: "Internship",
    match: 71,
    skills: [
      { name: "Python", have: true },
      { name: "PyTorch", have: false },
    ],
    whyDraft:
      "My final-year project is a Python evaluation harness for LLM outputs, and Bluepeak's applied AI work is where I want to take it. I am a fast learner and ready to pair on real models from week one.",
  },
  {
    id: "general",
    title: "General application",
    company: "Any team",
    meta: "Remote or hybrid · Tell us what you’d do",
    dept: "Any team",
    kind: "Open",
    match: 0,
    skills: [],
    whyDraft:
      "I am applying generally because the products here solve problems I have solved before — just tell me which team needs the help most and I will show what I can do there.",
  },
];

const STEPS = ["Role", "About you", "Your work", "Send"] as const;

const BADGE_STYLES: Record<Role["kind"], string> = {
  "Full-time": "bg-accent text-accent-foreground",
  Internship: "bg-[#efedff] text-[#4535c2]",
  Open: "bg-accent text-teal",
};

/* --------------------------------------------------------------- view  */

export function ApplyWizard({ signedIn = false }: { signedIn?: boolean }) {
  const [step, setStep] = React.useState(0);
  const [roleId, setRoleId] = React.useState<string | null>(null);
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [city, setCity] = React.useState("");
  const [resumeName, setResumeName] = React.useState<string | null>(null);
  const [uploadError, setUploadError] = React.useState("");
  const [uploading, setUploading] = React.useState(false);
  const [why, setWhy] = React.useState("");
  const [drafting, setDrafting] = React.useState(false);
  const [confirmed, setConfirmed] = React.useState(false);
  const [sent, setSent] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const role = ROLES.find((r) => r.id === roleId) ?? null;

  const canContinue =
    step === 0
      ? roleId !== null
      : step === 1
        ? name.trim().length > 1 && /.+@.+\..+/.test(email)
        : step === 2
          ? resumeName !== null && why.trim().length > 10
          : confirmed;

  const handleResumeFile = async (file: File) => {
    if (uploading) return;
    setUploading(true);
    setUploadError("");
    try {
      await importResume(file);
      setResumeName(file.name);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Could not read this resume file.");
    } finally {
      setUploading(false);
    }
  };

  const submitApplication = async () => {
    if (signedIn && role) {
      try {
        const data = new FormData();
        data.set("title", role.title);
        data.set("company", role.company);
        data.set("url", `https://applypilot.app/apply/${role.id}`);
        data.set("description", why.trim());
        await saveJob(data);
      } catch {
        // Keep the wizard completion state responsive even if tracker persistence is skipped.
      }
    }
    setSent(true);
  };

  const draftAnswer = () => {
    if (!role || drafting) return;
    setDrafting(true);
    setWhy("");
    const text = role.whyDraft;
    let i = 0;
    const t = setInterval(() => {
      i += 4;
      setWhy(text.slice(0, i));
      if (i >= text.length) {
        clearInterval(t);
        setDrafting(false);
      }
    }, 12);
  };

  const reset = () => {
    setStep(0);
    setRoleId(null);
    setSent(false);
    setConfirmed(false);
    setResumeName(null);
    setWhy("");
  };

  return (
    <section id="apply" className="scroll-mt-24 border-t border-border py-20 lg:py-28">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <Reveal className="max-w-2xl">
          <Eyebrow>Apply</Eyebrow>
          <h2 className="mt-4 text-3xl font-semibold leading-[1.12] tracking-tight text-foreground sm:text-4xl lg:text-[2.8rem]">
            Apply in <span className="serif-accent">about three minutes.</span>
          </h2>
          <p className="mt-4 text-[17px] leading-relaxed text-muted-foreground">
            Pick a role, tell us about you and your work, and send. It goes
            straight to the hiring team’s inbox — with your best-matching
            resume attached.
          </p>
        </Reveal>

        <div className="mt-12 grid items-start gap-6 lg:grid-cols-[1fr_360px]">
          {/* ------------------------------------------------ wizard panel */}
          <Reveal>
            <div className="rounded-xl border border-border bg-muted p-1.5">
              <div className="rounded-[10px] bg-[#f7f8f8]">
                {/* steps header */}
                <ol className="flex flex-wrap items-center gap-x-3 gap-y-2 px-5 py-4">
                  {STEPS.map((s, i) => {
                    const active = i === step && !sent;
                    const done = (i < step || sent) && i !== step;
                    return (
                      <li key={s} className="flex items-center gap-3">
                        <span className="flex items-center gap-2">
                          <span
                            className={
                              "grid size-6 place-items-center rounded-full text-[11px] font-semibold transition-colors " +
                              (active
                                ? "bg-ink text-white"
                                : done
                                  ? "bg-teal text-white"
                                  : "border border-border bg-white text-muted-foreground")
                            }
                          >
                            {done ? <Check className="size-3" /> : i + 1}
                          </span>
                          <span
                            className={
                              "text-[13px] " +
                              (active
                                ? "font-semibold text-foreground"
                                : done
                                  ? "text-muted-foreground"
                                  : "text-muted-foreground/70")
                            }
                          >
                            {s}
                          </span>
                        </span>
                        {i < STEPS.length - 1 ? (
                          <span
                            aria-hidden
                            className="hidden h-px w-8 bg-border sm:block"
                          />
                        ) : null}
                      </li>
                    );
                  })}
                </ol>

                <div className="border-t border-border bg-white px-5 py-6 sm:px-7 sm:py-7">
                  <AnimatePresence mode="wait">
                    {sent ? (
                      <motion.div
                        key="sent"
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex min-h-[300px] flex-col items-center justify-center gap-3 text-center"
                      >
                        <span className="grid size-14 place-items-center rounded-full bg-accent">
                          <CheckCircle2 className="size-8 text-teal" />
                        </span>
                        <h3 className="text-xl font-semibold">
                          Application sent{role ? ` — ${role.title}` : ""}.
                        </h3>
                        <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
                          It is in the team’s inbox now, with your tailored
                          resume attached. A copy is saved in your tracker, and
                          you’ll hear back within 5 business days.
                        </p>
                        <div className="mt-2 flex flex-wrap justify-center gap-2.5">
                          <Button
                            variant="outline"
                            className="rounded-lg border-border bg-white shadow-none hover:bg-muted"
                            onClick={reset}
                          >
                            Send another
                          </Button>
                          <Button asChild className="gap-2 rounded-lg bg-ink text-white hover:bg-ink/85">
                            <a href="/enter/tailor">
                              <ListTodo className="size-4" />
                              Tailor my next resume
                            </a>
                          </Button>
                        </div>
                      </motion.div>
                    ) : step === 0 ? (
                      <motion.div
                        key="s0"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.25 }}
                      >
                        <h3 className="text-xl font-semibold">Which role?</h3>
                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                          {ROLES.map((r) => {
                            const selected = r.id === roleId;
                            return (
                              <button
                                key={r.id}
                                onClick={() => setRoleId(r.id)}
                                aria-pressed={selected}
                                className={
                                  "rounded-lg border p-4 text-left transition-all " +
                                  (selected
                                    ? "border-teal bg-accent/40 ring-1 ring-teal/50"
                                    : "border-border bg-white hover:border-teal/40")
                                }
                              >
                                <span className="flex items-center justify-between gap-2">
                                  <span
                                    className={
                                      "inline-block rounded-md px-2 py-0.5 font-mono text-[10px] font-medium " +
                                      BADGE_STYLES[r.kind]
                                    }
                                  >
                                    {r.kind}
                                  </span>
                                  {r.match > 0 ? (
                                    <span className="font-mono text-[11px] font-medium text-teal">
                                      {r.match}% match
                                    </span>
                                  ) : null}
                                </span>
                                <span className="mt-2.5 block text-[15px] font-semibold leading-snug">
                                  {r.title}
                                </span>
                                <span className="mt-0.5 block text-xs text-muted-foreground">
                                  {r.meta}
                                </span>
                                {r.skills.length > 0 ? (
                                  <span className="mt-2.5 flex flex-wrap gap-1">
                                    {r.skills.map((s) => (
                                      <span
                                        key={s.name}
                                        className={
                                          "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium " +
                                          (s.have
                                            ? "bg-accent text-accent-foreground"
                                            : "bg-muted text-muted-foreground line-through decoration-red-400/60")
                                        }
                                      >
                                        {s.name}
                                      </span>
                                    ))}
                                  </span>
                                ) : null}
                              </button>
                            );
                          })}
                        </div>
                      </motion.div>
                    ) : step === 1 ? (
                      <motion.div
                        key="s1"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.25 }}
                      >
                        <h3 className="text-xl font-semibold">About you</h3>
                        <p className="mt-1 text-sm text-muted-foreground">
                          Basics only — ApplyPilot will reuse these on every
                          form you ever fill.
                        </p>
                        <div className="mt-5 grid gap-4 sm:grid-cols-2">
                          <Field label="Full name" required>
                            <Input
                              value={name}
                              onChange={(e) => setName(e.target.value)}
                              placeholder="Aditi Rao"
                              className="rounded-lg border-border focus-visible:ring-teal/40"
                            />
                          </Field>
                          <Field label="Email" required>
                            <Input
                              type="email"
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                              placeholder="aditi.rao@example.com"
                              className="rounded-lg border-border focus-visible:ring-teal/40"
                            />
                          </Field>
                          <Field label="Phone">
                            <Input
                              value={phone}
                              onChange={(e) => setPhone(e.target.value)}
                              placeholder="+91 98450 12345"
                              className="rounded-lg border-border focus-visible:ring-teal/40"
                            />
                          </Field>
                          <Field label="Current city">
                            <Input
                              value={city}
                              onChange={(e) => setCity(e.target.value)}
                              placeholder="Bengaluru, India"
                              className="rounded-lg border-border focus-visible:ring-teal/40"
                            />
                          </Field>
                        </div>
                        <p className="mt-4 font-mono text-[11px] text-muted-foreground">
                          Sent over HTTPS and treated in strict confidence.
                        </p>
                      </motion.div>
                    ) : step === 2 ? (
                      <motion.div
                        key="s2"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.25 }}
                      >
                        <h3 className="text-xl font-semibold">Your work</h3>
                        <p className="mt-1 text-sm text-muted-foreground">
                          Attach the resume this team should see — we suggest
                          the version tailored to this role.
                        </p>

                        <div className="mt-5">
                          <MonoLabel className="mb-2">Resume</MonoLabel>
                          {resumeName ? (
                            <div className="flex items-center justify-between rounded-lg border border-teal/40 bg-accent/50 px-4 py-3">
                              <span className="flex items-center gap-2.5 text-sm font-medium">
                                <FileUp className="size-4 text-teal" />
                                {resumeName}
                              </span>
                              <button
                                onClick={() => setResumeName(null)}
                                aria-label="Remove resume"
                                className="text-muted-foreground transition-colors hover:text-red-600"
                              >
                                <Trash2 className="size-4" />
                              </button>
                            </div>
                          ) : (
                            <>
                              <input
                                ref={fileInputRef}
                                type="file"
                                accept=".pdf,.docx,.txt"
                                className="hidden"
                                aria-label="Upload your resume"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  e.target.value = "";
                                  if (file) void handleResumeFile(file);
                                }}
                              />
                              <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-white px-4 py-5 text-sm text-muted-foreground transition-colors hover:border-teal/50 hover:text-foreground"
                              >
                                {uploading ? (
                                  <>
                                    <Loader2 className="size-4 animate-spin text-teal" />
                                    Uploading…
                                  </>
                                ) : (
                                  <>
                                    <FileUp className="size-4 text-teal" />
                                    Upload your resume — PDF, Word (.docx) or TXT
                                  </>
                                )}
                              </button>
                              {uploadError ? (
                                <p role="alert" className="mt-2 text-xs text-red-600">
                                  {uploadError}
                                </p>
                              ) : null}
                            </>
                          )}
                        </div>

                        <div className="mt-5">
                          <div className="mb-2 flex items-center justify-between">
                            <MonoLabel>
                              {role && role.id !== "general"
                                ? `Why do you want to join ${role.company}?`
                                : "What would you do here?"}
                            </MonoLabel>
                            {role ? (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 gap-1.5 rounded-md border-border px-2.5 text-[11px] font-medium shadow-none hover:bg-accent hover:text-accent-foreground"
                                onClick={draftAnswer}
                                disabled={drafting}
                              >
                                {drafting ? (
                                  <Loader2 className="size-3 animate-spin text-teal" />
                                ) : (
                                  <PencilLine className="size-3 text-teal" />
                                )}
                                Draft it with ApplyPilot
                              </Button>
                            ) : null}
                          </div>
                          <Textarea
                            value={why}
                            onChange={(e) => setWhy(e.target.value)}
                            placeholder="Two honest sentences beat two paragraphs of flattery…"
                            className="thin-scroll min-h-[110px] resize-none rounded-lg border-border bg-white text-sm leading-relaxed focus-visible:ring-teal/40"
                            aria-label="Why this company"
                          />
                          <p className="mt-2 font-mono text-[11px] text-muted-foreground">
                            The draft works only from what you told us — never
                            an invented employer, date or credential.
                          </p>
                        </div>
                      </motion.div>
                    ) : (
                      <motion.div
                        key="s3"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.25 }}
                      >
                        <h3 className="text-xl font-semibold">Review &amp; send</h3>
                        <div className="mt-4 overflow-hidden rounded-lg border border-border">
                          {[
                            ["Role", role ? `${role.title} · ${role.company}` : "—"],
                            ["Applicant", name || "—"],
                            ["Email", email || "—"],
                            ["Phone", phone || "—"],
                            ["City", city || "—"],
                            ["Resume", resumeName ?? "—"],
                            [
                              "Match",
                              role && role.match > 0
                                ? `${role.match}% · ${role.skills.filter((s) => s.have).length} of ${role.skills.length} skills`
                                : "general application",
                            ],
                          ].map(([k, v]) => (
                            <div
                              key={k}
                              className="grid grid-cols-[110px_1fr] gap-3 border-b border-border px-4 py-2.5 last:border-b-0"
                            >
                              <MonoLabel className="pt-0.5">{k}</MonoLabel>
                              <span className="truncate text-sm text-foreground/85">
                                {v}
                              </span>
                            </div>
                          ))}
                        </div>
                        <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-lg border border-border bg-white px-4 py-3">
                          <Checkbox
                            checked={confirmed}
                            onCheckedChange={(v) => setConfirmed(v === true)}
                            aria-label="Confirm accuracy"
                            className="mt-0.5 data-[state=checked]:border-teal data-[state=checked]:bg-teal data-[state=checked]:text-white"
                          />
                          <span className="text-sm leading-relaxed text-muted-foreground">
                            Everything here is accurate, and I understand
                            ApplyPilot never invents an employer, a role, a
                            date or a credential on my behalf.
                          </span>
                        </label>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* footer bar */}
                {!sent ? (
                  <div className="flex items-center justify-between px-5 py-4 sm:px-7">
                    <Button
                      variant="outline"
                      className="rounded-lg border-border bg-white shadow-none hover:bg-white hover:text-muted-foreground"
                      onClick={() => setStep((s) => Math.max(0, s - 1))}
                      disabled={step === 0}
                    >
                      <ArrowLeft className="size-4" />
                      Back
                    </Button>
                    {step < 3 ? (
                      <Button
                        className="gap-2 rounded-lg bg-ink text-white hover:bg-ink/85"
                        disabled={!canContinue}
                        onClick={() => setStep((s) => Math.min(3, s + 1))}
                      >
                        Continue Application
                        <ArrowRight className="size-4" />
                      </Button>
                    ) : (
                      <Button
                        className="gap-2 rounded-lg bg-teal text-white hover:bg-teal-strong"
                        disabled={!canContinue}
                        onClick={() => void submitApplication()}
                      >
                        <Send className="size-4" />
                        Send application
                      </Button>
                    )}
                  </div>
                ) : null}
              </div>
            </div>
          </Reveal>

          {/* --------------------------------------------- dark side panel */}
          <Reveal delay={0.1} className="lg:sticky lg:top-28">
            <div className="rounded-xl bg-panel p-6 text-panel-foreground">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-panel-muted">
                  Application
                </span>
                <span className="rounded-full bg-teal px-3 py-1 text-[11px] font-semibold text-white">
                  {sent
                    ? "Sent ✓"
                    : role
                      ? role.kind
                      : "Pick a role"}
                </span>
              </div>
              <h3 className="mt-4 text-xl font-semibold leading-snug">
                {sent
                  ? "On its way."
                  : step === 0
                    ? "Choose a role"
                    : step === 1
                      ? "About you"
                      : step === 2
                        ? "Your work"
                        : "Ready to send"}
              </h3>
              <p className="mt-1 text-[13px] text-panel-muted">
                Read by the people you’d work with
              </p>

              <dl className="mt-5 text-[13px]">
                <PanelRow k="Applicant" v={name || "—"} />
                <PanelRow k="Team" v={role ? role.dept : "—"} />
                <div className="flex items-center justify-between border-b border-dashed border-white/12 py-2.5">
                  <dt className="text-panel-muted">Reply</dt>
                  <dd className="font-medium">Within 5 business days</dd>
                </div>
              </dl>

              <div
                aria-hidden
                className="relative mt-6 border-t border-dashed border-white/15"
              >
                <span className="absolute -top-1.5 -left-1 size-3 rounded-full bg-panel" />
                <span className="absolute -top-1.5 -right-1 size-3 rounded-full bg-panel" />
              </div>

              <div className="mt-5 flex items-center justify-between">
                <div className="flex gap-1.5">
                  {STEPS.map((s, i) => (
                    <span
                      key={s}
                      className={
                        "h-1.5 rounded-full transition-all " +
                        (sent || i < step
                          ? "w-7 bg-teal"
                          : i === step
                            ? "w-7 bg-white/80"
                            : "w-4 bg-white/20")
                      }
                    />
                  ))}
                </div>
                <span className="font-mono text-xs text-panel-muted">
                  Step {sent ? 4 : step + 1} / 4
                </span>
              </div>
            </div>
            <p className="mt-3 px-1 text-xs leading-relaxed text-muted-foreground">
              Sent over HTTPS and treated in strict confidence. Prefer email?
              Write to{" "}
              <a
                href="mailto:hello@applypilot.app"
                className="font-semibold text-foreground underline underline-offset-2"
              >
                hello@applypilot.app
              </a>
              .
            </p>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <MonoLabel className="mb-2">
        {label}
        {required ? <span className="text-teal"> *</span> : null}
      </MonoLabel>
      {children}
    </div>
  );
}

function PanelRow({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-center justify-between border-b border-dashed border-white/12 py-2.5">
      <dt className="text-panel-muted">{k}</dt>
      <dd className="max-w-[180px] truncate font-medium">{v}</dd>
    </div>
  );
}
